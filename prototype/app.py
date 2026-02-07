"""Syynamon - AI Chord Analyzer メインアプリケーション。

Streamlit ベースのコード認識 + 歌詞文字起こしプロトタイプUI。
"""

import streamlit as st

from services.audio_loader import load_audio_from_bytes
from services.beat_tracker import detect_beats
from services.chord_analyzer import AnalysisResult, analyze_chords
from services.key_detector import detect_key
from services.lyrics_transcriber import (
    TranscriptionResult,
    format_lyrics_srt,
    format_lyrics_text,
    transcribe_lyrics,
)
from services.visualizer import (
    format_chord_text,
    plot_chord_timeline,
    plot_chromagram,
    plot_waveform,
)
from utils.music_theory import (
    format_chord_for_key,
    get_diatonic_chords,
    to_roman_numeral,
)


def _build_sync_data(chords: list, lyrics_result: TranscriptionResult) -> list[dict]:
    """コード進行と歌詞を時間軸で同期したテーブルデータを構築する。

    各歌詞セグメントに対して、その時間範囲に重なるコードを紐付ける。

    Args:
        chords: コードセグメントリスト
        lyrics_result: 歌詞文字起こし結果

    Returns:
        同期データの辞書リスト
    """
    sync_data = []
    for lyric_seg in lyrics_result.segments:
        overlapping_chords = []
        for chord_seg in chords:
            if (
                chord_seg.start_time < lyric_seg.end_time
                and chord_seg.end_time > lyric_seg.start_time
            ):
                overlapping_chords.append(chord_seg.chord)

        chord_str = " → ".join(overlapping_chords) if overlapping_chords else "-"

        sync_data.append(
            {
                "時間": f"{lyric_seg.start_time:.1f}s - {lyric_seg.end_time:.1f}s",
                "コード": chord_str,
                "歌詞": lyric_seg.text,
            }
        )
    return sync_data


def _format_sync_text(chords: list, lyrics_result: TranscriptionResult) -> str:
    """コード進行と歌詞の同期テキストをフォーマットする。

    Args:
        chords: コードセグメントリスト
        lyrics_result: 歌詞文字起こし結果

    Returns:
        フォーマット済み同期テキスト
    """
    lines: list[str] = []
    for lyric_seg in lyrics_result.segments:
        overlapping_chords = []
        for chord_seg in chords:
            if (
                chord_seg.start_time < lyric_seg.end_time
                and chord_seg.end_time > lyric_seg.start_time
            ):
                overlapping_chords.append(chord_seg.chord)

        time_str = (
            f"{int(lyric_seg.start_time // 60):02d}"
            f":{int(lyric_seg.start_time % 60):02d}"
        )
        chord_str = " ".join(overlapping_chords) if overlapping_chords else "-"
        lines.append(f"[{time_str}] [{chord_str}] {lyric_seg.text}")

    return "\n".join(lines)


# --- Streamlit UI ---
st.set_page_config(
    page_title="Syynamon - AI Chord Analyzer",
    page_icon="🎵",
    layout="wide",
)

st.title("🎵 Syynamon - AI Chord Analyzer")
st.markdown("音声ファイルからコード進行と歌詞を自動解析します。")

# --- サイドバー: パラメータ設定 ---
with st.sidebar:
    st.header("⚙️ パラメータ設定")

    st.subheader("コード解析")
    chord_types = st.multiselect(
        "コードタイプフィルタ",
        ["Major/Minor", "7th", "dim/aug", "sus"],
        default=["Major/Minor", "7th"],
        help="認識対象とするコードタイプを選択",
    )
    confidence_threshold = st.slider(
        "確信度しきい値",
        min_value=0.0,
        max_value=1.0,
        value=0.3,
        step=0.05,
        help="この値以下の確信度のコードは 'N' に置換",
    )
    merge_short = st.checkbox(
        "短いセグメントをマージ",
        value=True,
        help="短すぎるコードセグメントを前後にマージ",
    )

    st.subheader("歌詞文字起こし")
    enable_lyrics = st.checkbox(
        "歌詞文字起こしを有効化",
        value=False,
        help="Demucs + Whisper で歌詞を文字起こし（処理時間が増加します）",
    )
    lyrics_language = st.selectbox(
        "言語設定",
        options=["auto", "ja", "en"],
        format_func=lambda x: {"auto": "自動検出", "ja": "日本語", "en": "英語"}[x],
        help="文字起こしの言語を指定（自動検出も可能）",
    )
    use_vocal_separation = st.checkbox(
        "ボーカル分離を使用",
        value=True,
        help="Demucs でボーカルを分離してから文字起こし（精度向上、処理時間増加）",
    )

# --- メイン: ファイルアップロード ---
uploaded_file = st.file_uploader(
    "音声ファイルをアップロード",
    type=["mp3", "wav"],
    help="対応形式: MP3, WAV（最大10分）",
)

if uploaded_file is not None:
    # 音声再生プレイヤー
    st.audio(uploaded_file, format=f"audio/{uploaded_file.name.split('.')[-1]}")

    # 解析ボタン
    if st.button("🔍 解析開始", type="primary", use_container_width=True):
        # 総ステップ数を計算（歌詞解析の有無で変動）
        total_steps = 6 if enable_lyrics else 5

        with st.spinner("解析中..."):
            progress = st.progress(0, text="音声を読み込み中...")

            # 1. 音声読み込み
            try:
                audio = load_audio_from_bytes(
                    uploaded_file.getvalue(),
                    uploaded_file.name,
                )
            except ValueError as e:
                st.error(f"音声読み込みエラー: {e}")
                st.stop()

            progress.progress(int(100 / total_steps), text="ビートを検出中...")

            # 2. ビート検出
            beat_info = detect_beats(audio.y, audio.sr)

            progress.progress(int(200 / total_steps), text="キーを検出中...")

            # 3. キー検出
            key_info = detect_key(audio.y, audio.sr)

            progress.progress(int(300 / total_steps), text="コードを解析中...")

            # 4. コード解析
            chords = analyze_chords(audio.y, audio.sr, beat_info.beats)

            # 確信度フィルタ適用
            for seg in chords:
                if seg.confidence < confidence_threshold:
                    seg.chord = "N"

            # キーに応じた表記変換
            key_str = f"{key_info.key}{'' if key_info.scale == 'major' else 'm'}"
            for seg in chords:
                seg.chord = format_chord_for_key(seg.chord, key_str)

            # AnalysisResult 構築
            result = AnalysisResult(
                key=key_info.key,
                scale=key_info.scale,
                bpm=beat_info.bpm,
                beats=beat_info.beats,
                chords=chords,
            )

            # 5. 歌詞文字起こし（有効時）
            lyrics_result: TranscriptionResult | None = None
            if enable_lyrics:
                progress.progress(
                    int(400 / total_steps),
                    text="歌詞を文字起こし中（ボーカル分離 + 音声認識）...",
                )
                try:
                    lang = None if lyrics_language == "auto" else lyrics_language
                    lyrics_result = transcribe_lyrics(
                        audio.y,
                        audio.sr,
                        language=lang,
                        use_vocal_separation=use_vocal_separation,
                    )
                except Exception as e:
                    st.warning(f"歌詞文字起こしエラー: {e}")

            progress.progress(
                int((total_steps - 1) * 100 / total_steps),
                text="可視化を生成中...",
            )

            progress.progress(100, text="完了！")

        # --- 解析情報 ---
        st.divider()
        st.subheader("📊 解析情報")
        col1, col2, col3, col4 = st.columns(4)
        with col1:
            scale_label = "Major" if result.scale == "major" else "Minor"
            st.metric("キー", f"{result.key} {scale_label}")
        with col2:
            st.metric("BPM", f"{result.bpm:.1f}")
        with col3:
            st.metric("ビート数", len(result.beats))
        with col4:
            st.metric("コード数", len(result.chords))

        # ダイアトニックコード表示
        diatonic = get_diatonic_chords(result.key, result.scale)
        st.info(f"ダイアトニックコード: {' - '.join(diatonic)}")

        # --- タブで切り替え表示 ---
        if lyrics_result:
            tab_chords, tab_lyrics, tab_sync = st.tabs(
                ["🎸 コード進行", "🎤 歌詞", "🔗 コード + 歌詞"]
            )
        else:
            tab_chords = st.container()

        # --- コード進行タブ ---
        with tab_chords:
            # 波形 + ビート
            st.subheader("🎼 波形 + ビート")
            waveform_fig = plot_waveform(audio.y, audio.sr, result.beats)
            st.pyplot(waveform_fig)

            # クロマグラム
            st.subheader("🎹 クロマグラム")
            chroma_fig = plot_chromagram(audio.y, audio.sr)
            st.pyplot(chroma_fig)

            # コード進行タイムライン
            st.subheader("🎸 コード進行")
            timeline_fig = plot_chord_timeline(result.chords, audio.duration)
            st.pyplot(timeline_fig)

            # コード進行詳細テーブル
            st.subheader("📋 コード進行詳細")
            chord_data = []
            for seg in result.chords:
                roman = to_roman_numeral(seg.chord, result.key, result.scale)
                chord_data.append(
                    {
                        "コード": seg.chord,
                        "ローマ数字": roman,
                        "開始": f"{seg.start_time:.2f}s",
                        "終了": f"{seg.end_time:.2f}s",
                        "確信度": f"{seg.confidence:.0%}",
                    }
                )
            st.dataframe(chord_data, use_container_width=True)

            # テキスト出力
            st.subheader("📝 コード進行テキスト")
            chord_text = format_chord_text(result.chords)
            st.code(chord_text, language=None)

            st.download_button(
                label="📥 コード進行をダウンロード",
                data=chord_text,
                file_name=f"{audio.filename}_chords.txt",
                mime="text/plain",
            )

        # --- 歌詞タブ ---
        if lyrics_result:
            with tab_lyrics:
                st.subheader("🎤 歌詞")

                # 言語情報
                lang_name = {
                    "ja": "日本語",
                    "en": "英語",
                    "zh": "中国語",
                    "ko": "韓国語",
                }.get(lyrics_result.language, lyrics_result.language)
                st.info(
                    f"検出言語: {lang_name} "
                    f"（確信度: {lyrics_result.language_probability:.0%}）"
                )

                # タイムスタンプ付き歌詞表示
                st.subheader("📝 タイムスタンプ付き歌詞")
                lyrics_text = format_lyrics_text(lyrics_result)
                st.code(lyrics_text, language=None)

                # 歌詞セグメント詳細テーブル
                st.subheader("📋 セグメント詳細")
                lyrics_data = []
                for seg in lyrics_result.segments:
                    lyrics_data.append(
                        {
                            "歌詞": seg.text,
                            "開始": f"{seg.start_time:.2f}s",
                            "終了": f"{seg.end_time:.2f}s",
                            "単語数": len(seg.words),
                        }
                    )
                st.dataframe(lyrics_data, use_container_width=True)

                # ダウンロードボタン
                col_dl1, col_dl2 = st.columns(2)
                with col_dl1:
                    st.download_button(
                        label="📥 歌詞テキストをダウンロード",
                        data=lyrics_text,
                        file_name=f"{audio.filename}_lyrics.txt",
                        mime="text/plain",
                    )
                with col_dl2:
                    srt_text = format_lyrics_srt(lyrics_result)
                    st.download_button(
                        label="📥 SRT字幕をダウンロード",
                        data=srt_text,
                        file_name=f"{audio.filename}_lyrics.srt",
                        mime="text/plain",
                    )

            # --- コード + 歌詞同期タブ ---
            with tab_sync:
                st.subheader("🔗 コード進行 + 歌詞（時間同期）")
                st.markdown("コード進行と歌詞を時間軸で同期して表示します。")

                sync_data = _build_sync_data(result.chords, lyrics_result)
                st.dataframe(sync_data, use_container_width=True)

                # 同期テキスト出力
                st.subheader("📝 同期テキスト")
                sync_text = _format_sync_text(result.chords, lyrics_result)
                st.code(sync_text, language=None)

                st.download_button(
                    label="📥 同期テキストをダウンロード",
                    data=sync_text,
                    file_name=f"{audio.filename}_chord_lyrics.txt",
                    mime="text/plain",
                )
