"""歌詞文字起こしモジュール。

Demucs によるボーカル分離 + faster-whisper による音声認識で、
音楽ファイルから歌詞をタイムスタンプ付きで文字起こしする。

パイプライン:
  1. vocal_separator でボーカルトラックを分離
  2. faster-whisper (large-v3-turbo, INT8) で文字起こし
  3. 単語レベル・セグメントレベルのタイムスタンプを返却
"""

from dataclasses import dataclass, field

import numpy as np
from numpy.typing import NDArray

from services.vocal_separator import separate_vocals

# faster-whisper デフォルト設定
DEFAULT_MODEL_SIZE: str = "large-v3-turbo"
DEFAULT_COMPUTE_TYPE: str = "int8"
DEFAULT_DEVICE: str = "cpu"

# Whisper のサンプリングレート（固定 16kHz）
WHISPER_SR: int = 16000


@dataclass
class WordSegment:
    """単語レベルのセグメントを格納するデータクラス。"""

    word: str  # 単語テキスト
    start_time: float  # 開始時刻（秒）
    end_time: float  # 終了時刻（秒）
    confidence: float  # 確信度（0.0-1.0）


@dataclass
class LyricSegment:
    """歌詞セグメントを格納するデータクラス。"""

    text: str  # セグメントテキスト
    start_time: float  # 開始時刻（秒）
    end_time: float  # 終了時刻（秒）
    confidence: float  # 確信度（0.0-1.0）
    language: str  # 検出言語コード（"ja", "en" 等）
    words: list[WordSegment] = field(default_factory=list)


@dataclass
class TranscriptionResult:
    """文字起こし結果を格納するデータクラス。"""

    segments: list[LyricSegment]  # 歌詞セグメントリスト
    language: str  # 検出された主要言語
    language_probability: float  # 言語検出の確信度
    duration: float  # 音声の長さ（秒）
    text: str  # 全文テキスト


def _resample_for_whisper(y: NDArray[np.float32], sr: int) -> NDArray[np.float32]:
    """Whisper 用に 16kHz にリサンプリングする。

    Args:
        y: 入力波形
        sr: 入力のサンプリングレート

    Returns:
        16kHz にリサンプリングされた波形
    """
    if sr == WHISPER_SR:
        return y

    import librosa

    return librosa.resample(y, orig_sr=sr, target_sr=WHISPER_SR)


def _load_whisper_model(
    model_size: str = DEFAULT_MODEL_SIZE,
    device: str = DEFAULT_DEVICE,
    compute_type: str = DEFAULT_COMPUTE_TYPE,
):
    """faster-whisper モデルをロードする。

    Args:
        model_size: モデルサイズ（"large-v3-turbo", "medium" 等）
        device: デバイス（"cpu", "cuda"）
        compute_type: 計算精度（"int8", "float16", "float32"）

    Returns:
        WhisperModel インスタンス
    """
    from faster_whisper import WhisperModel

    return WhisperModel(model_size, device=device, compute_type=compute_type)


def transcribe_lyrics(
    y: NDArray[np.float32],
    sr: int,
    language: str | None = None,
    model_size: str = DEFAULT_MODEL_SIZE,
    use_vocal_separation: bool = True,
) -> TranscriptionResult:
    """音声から歌詞を文字起こしする。

    Demucs でボーカルを分離した後、faster-whisper で文字起こしを行う。
    単語レベルのタイムスタンプ付きで結果を返す。

    Args:
        y: 入力波形（モノラル、float32）
        sr: サンプリングレート
        language: 言語コード（None で自動検出、"ja"/"en" 等で指定）
        model_size: Whisper モデルサイズ
        use_vocal_separation: ボーカル分離を使用するか

    Returns:
        タイムスタンプ付き歌詞の文字起こし結果
    """
    # Step 1: ボーカル分離（オプション）
    if use_vocal_separation:
        separation = separate_vocals(y, sr)
        vocals = separation.vocals
        vocals_sr = separation.sr
    else:
        vocals = y
        vocals_sr = sr

    # Step 2: Whisper 用にリサンプリング（16kHz）
    vocals_16k = _resample_for_whisper(vocals, vocals_sr)

    # Step 3: faster-whisper で文字起こし
    model = _load_whisper_model(model_size)

    segments_iter, info = model.transcribe(
        vocals_16k,
        language=language,
        word_timestamps=True,
        vad_filter=True,
        vad_parameters={
            "min_silence_duration_ms": 500,
            "speech_pad_ms": 200,
        },
    )

    # Step 4: 結果を LyricSegment に変換
    lyric_segments: list[LyricSegment] = []
    full_text_parts: list[str] = []

    for segment in segments_iter:
        # 単語レベルのセグメント構築
        words: list[WordSegment] = []
        if segment.words:
            for word_info in segment.words:
                words.append(
                    WordSegment(
                        word=word_info.word,
                        start_time=word_info.start,
                        end_time=word_info.end,
                        confidence=word_info.probability,
                    )
                )

        lyric_seg = LyricSegment(
            text=segment.text.strip(),
            start_time=segment.start,
            end_time=segment.end,
            confidence=segment.avg_logprob,
            language=info.language,
            words=words,
        )
        lyric_segments.append(lyric_seg)
        full_text_parts.append(segment.text.strip())

    return TranscriptionResult(
        segments=lyric_segments,
        language=info.language,
        language_probability=info.language_probability,
        duration=info.duration,
        text="\n".join(full_text_parts),
    )


def format_lyrics_text(result: TranscriptionResult) -> str:
    """文字起こし結果を表示用テキストにフォーマットする。

    Args:
        result: 文字起こし結果

    Returns:
        タイムスタンプ付きの歌詞テキスト
    """
    lines: list[str] = []
    for seg in result.segments:
        timestamp = _format_timestamp(seg.start_time)
        lines.append(f"[{timestamp}] {seg.text}")
    return "\n".join(lines)


def format_lyrics_srt(result: TranscriptionResult) -> str:
    """文字起こし結果を SRT 形式にフォーマットする。

    Args:
        result: 文字起こし結果

    Returns:
        SRT 形式の字幕テキスト
    """
    lines: list[str] = []
    for i, seg in enumerate(result.segments, 1):
        start = _format_timestamp_srt(seg.start_time)
        end = _format_timestamp_srt(seg.end_time)
        lines.append(f"{i}")
        lines.append(f"{start} --> {end}")
        lines.append(seg.text)
        lines.append("")
    return "\n".join(lines)


def _format_timestamp(seconds: float) -> str:
    """秒数を MM:SS 形式にフォーマットする。

    Args:
        seconds: 秒数

    Returns:
        "MM:SS" 形式の文字列
    """
    minutes = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{minutes:02d}:{secs:02d}"


def _format_timestamp_srt(seconds: float) -> str:
    """秒数を SRT タイムスタンプ形式にフォーマットする。

    Args:
        seconds: 秒数

    Returns:
        "HH:MM:SS,mmm" 形式の文字列
    """
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds % 1) * 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"
