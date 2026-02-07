"""Celery タスク定義。

解析パイプラインを単一タスクとして逐次実行する。
numpy 配列のシリアライズコストを回避するため、タスクチェーンは使用しない。
進捗は Redis で別途管理する。

パイプライン:
  1. load_audio — 音声読込
  2. beat_detect — ビート検出
  3. key_detect — キー検出
  4. chord_recognize — コード認識（2系統アンサンブル）
  5. demucs_separate — ボーカル分離（歌詞有効時）
  6. lyrics_transcribe — 歌詞文字起こし（歌詞有効時）
  7. llm_correction — LLM 補正（有効時）
  8. store_results — PostgreSQL 保存
"""

import asyncio
import logging
import uuid

from app.models.database import get_sync_session
from app.models.db_models import AnalysisJob, AnalysisResult
from app.workers.celery_app import celery_app
from app.workers.progress import update_progress

logger = logging.getLogger(__name__)


def _to_native(obj):
    """numpy 型を Python ネイティブ型に再帰的に変換する。"""
    import numpy as np

    if isinstance(obj, np.integer):
        return int(obj)
    if isinstance(obj, np.floating):
        return float(obj)
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    if isinstance(obj, dict):
        return {k: _to_native(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_to_native(v) for v in obj]
    return obj


def _update_job_status(job_id: str, status: str, error_message: str | None = None) -> None:
    """ジョブステータスを DB で更新する。"""
    session = get_sync_session()
    try:
        job = session.query(AnalysisJob).filter(AnalysisJob.id == uuid.UUID(job_id)).first()
        if job:
            job.status = status
            if error_message:
                job.error_message = error_message
            session.commit()
    finally:
        session.close()


@celery_app.task(bind=True, name="analyze_pipeline")
def analyze_pipeline(self, job_id: str, file_path: str, options: dict) -> dict:
    """メイン解析パイプライン。

    Args:
        job_id: ジョブ ID
        file_path: アップロードされた音声ファイルのパス
        options: 解析オプション
            - enable_lyrics: 歌詞文字起こしを有効にするか
            - lyrics_language: 歌詞の言語（"auto", "ja", "en"）
            - use_vocal_separation: ボーカル分離を使用するか
            - enable_llm_correction: LLM 補正を有効にするか
            - confidence_threshold: 確信度閾値

    Returns:
        解析結果の辞書
    """
    enable_lyrics = options.get("enable_lyrics", False)
    total_steps = 8 if enable_lyrics else 5

    _update_job_status(job_id, "processing")

    try:
        # --- Step 1: 音声読込 ---
        update_progress(job_id, "load_audio", 1, total_steps, "音声を読み込み中...")
        from app.services.audio_service import load_audio

        audio = load_audio(file_path)
        logger.info("音声ロード完了: %s (%.1f秒)", audio.filename, audio.duration)

        # --- Step 2: ビート検出 ---
        update_progress(job_id, "beat_detect", 2, total_steps, "ビートを検出中...")
        from app.services.beat_service import detect_beats

        beat_info = detect_beats(audio.y, audio.sr)
        logger.info("ビート検出完了: BPM=%.1f, ビート数=%d", beat_info.bpm, len(beat_info.beats))

        # --- Step 3: キー検出 ---
        update_progress(job_id, "key_detect", 3, total_steps, "キーを検出中...")
        from app.services.key_service import detect_key

        key_info = detect_key(audio.y, audio.sr)
        logger.info("キー検出完了: %s %s (strength=%.2f)", key_info.key, key_info.scale, key_info.strength)

        # --- Step 4: コード認識 ---
        update_progress(job_id, "chord_recognize", 4, total_steps, "コードを解析中...")
        from app.services.chord_service import analyze_chords

        chord_segments = analyze_chords(
            audio.y,
            audio.sr,
            beat_info.beats,
            key=key_info.key,
            scale=key_info.scale,
        )
        logger.info("コード認識完了: %d セグメント", len(chord_segments))

        # コードを辞書に変換
        chords_data = [
            {
                "chord": seg.chord,
                "start_time": seg.start_time,
                "end_time": seg.end_time,
                "confidence": seg.confidence,
            }
            for seg in chord_segments
        ]

        # --- Step 5-6: 歌詞文字起こし（オプション） ---
        lyrics_data = None
        lyrics_text = None

        if enable_lyrics:
            update_progress(job_id, "demucs_separate", 5, total_steps, "ボーカルを分離中...")
            update_progress(job_id, "lyrics_transcribe", 6, total_steps, "歌詞を文字起こし中...")

            from app.services.lyrics_service import transcribe_lyrics

            use_separation = options.get("use_vocal_separation", True)
            language = options.get("lyrics_language")
            if language == "auto":
                language = None

            transcription = transcribe_lyrics(
                audio.y,
                audio.sr,
                language=language,
                use_vocal_separation=use_separation,
            )

            lyrics_data = [
                {
                    "text": seg.text,
                    "start_time": seg.start_time,
                    "end_time": seg.end_time,
                    "confidence": seg.confidence,
                    "language": seg.language,
                    "words": [
                        {
                            "word": w.word,
                            "start_time": w.start_time,
                            "end_time": w.end_time,
                            "confidence": w.confidence,
                        }
                        for w in seg.words
                    ],
                }
                for seg in transcription.segments
            ]
            lyrics_text = transcription.text
            logger.info("歌詞文字起こし完了: %d セグメント", len(transcription.segments))

        # --- Step 7: LLM 補正（オプション） ---
        structure_data = None
        llm_corrections_applied = False
        llm_corrections_count = 0

        llm_step = 7 if enable_lyrics else 5
        if options.get("enable_llm_correction", True):
            update_progress(
                job_id, "llm_correction", llm_step, total_steps, "コード進行を検証中（LLM）..."
            )

            from app.services.llm_service import correct_chord_progression

            correction_result = asyncio.get_event_loop().run_until_complete(
                correct_chord_progression(
                    chords=chords_data,
                    key=key_info.key,
                    scale=key_info.scale,
                    bpm=beat_info.bpm,
                    lyrics_text=lyrics_text,
                )
            )

            if correction_result.corrections_count > 0:
                chords_data = correction_result.corrected_chords
                llm_corrections_applied = True
                llm_corrections_count = correction_result.corrections_count
                logger.info("LLM 補正完了: %d 件の修正", correction_result.corrections_count)

            if correction_result.structure:
                structure_data = [
                    {
                        "label": seg.label,
                        "start_time": seg.start_time,
                        "end_time": seg.end_time,
                    }
                    for seg in correction_result.structure
                ]

        # --- Step 8: 結果保存 ---
        store_step = total_steps
        update_progress(job_id, "store_results", store_step, total_steps, "結果を保存中...")

        # ダウンビート推定（4拍子想定: 4拍ごとの先頭）
        downbeats = beat_info.beats[::4] if len(beat_info.beats) >= 4 else beat_info.beats[:1]

        # 確信度メトリクス
        chord_confidences = [c["confidence"] for c in chords_data]
        avg_chord_conf = sum(chord_confidences) / len(chord_confidences) if chord_confidences else 0.0

        confidence_data = {
            "overall": (avg_chord_conf + beat_info.confidence + key_info.strength) / 3.0,
            "chord_accuracy": avg_chord_conf,
            "beat_accuracy": beat_info.confidence,
            "key_confidence": key_info.strength,
        }

        # numpy 型を Python ネイティブ型に変換（JSON シリアライズ用）
        beats_native = _to_native(beat_info.beats)
        downbeats_native = _to_native(downbeats)
        chords_native = _to_native(chords_data)
        lyrics_native = _to_native(lyrics_data)
        structure_native = _to_native(structure_data)
        confidence_native = _to_native(confidence_data)

        # DB に保存
        session = get_sync_session()
        try:
            result = AnalysisResult(
                job_id=uuid.UUID(job_id),
                duration_seconds=float(audio.duration),
                sample_rate=int(audio.sr),
                key=key_info.key,
                scale=key_info.scale,
                bpm=float(beat_info.bpm),
                beats=beats_native,
                downbeats=downbeats_native,
                chords=chords_native,
                lyrics=lyrics_native,
                structure=structure_native,
                confidence=confidence_native,
                llm_corrections_applied=llm_corrections_applied,
                llm_corrections_count=llm_corrections_count,
            )
            session.add(result)
            session.commit()
        finally:
            session.close()

        _update_job_status(job_id, "completed")
        update_progress(job_id, "done", total_steps, total_steps, "完了！")

        logger.info("解析パイプライン完了: job_id=%s", job_id)
        return {"job_id": job_id, "status": "completed"}

    except Exception as e:
        logger.exception("解析パイプラインでエラーが発生: job_id=%s", job_id)
        _update_job_status(job_id, "failed", error_message=str(e))
        raise
