"""Syynamon - AI Chord Analyzer メインアプリケーション。

Streamlit ベースのコード認識プロトタイプUI。
"""

import streamlit as st

from services.audio_loader import load_audio_from_bytes
from services.beat_tracker import detect_beats
from services.chord_analyzer import AnalysisResult, analyze_chords
from services.key_detector import detect_key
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

st.set_page_config(
    page_title="Syynamon - AI Chord Analyzer",
    page_icon="🎵",
    layout="wide",
)

st.title("🎵 Syynamon - AI Chord Analyzer")
st.markdown("音声ファイルからコード進行を自動解析します。")

# --- サイドバー: パラメータ設定 ---
with st.sidebar:
    st.header("⚙️ パラメータ設定")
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

            progress.progress(20, text="ビートを検出中...")

            # 2. ビート検出
            beat_info = detect_beats(audio.y, audio.sr)

            progress.progress(40, text="キーを検出中...")

            # 3. キー検出
            key_info = detect_key(audio.y, audio.sr)

            progress.progress(60, text="コードを解析中...")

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

            progress.progress(80, text="可視化を生成中...")

            # AnalysisResult 構築
            result = AnalysisResult(
                key=key_info.key,
                scale=key_info.scale,
                bpm=beat_info.bpm,
                beats=beat_info.beats,
                chords=chords,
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

        # --- 波形 + ビート ---
        st.divider()
        st.subheader("🎼 波形 + ビート")
        waveform_fig = plot_waveform(audio.y, audio.sr, result.beats)
        st.pyplot(waveform_fig)

        # --- クロマグラム ---
        st.subheader("🎹 クロマグラム")
        chroma_fig = plot_chromagram(audio.y, audio.sr)
        st.pyplot(chroma_fig)

        # --- コード進行タイムライン ---
        st.subheader("🎸 コード進行")
        timeline_fig = plot_chord_timeline(result.chords, audio.duration)
        st.pyplot(timeline_fig)

        # --- コード進行詳細テーブル ---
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

        # --- テキスト出力 ---
        st.subheader("📝 コード進行テキスト")
        chord_text = format_chord_text(result.chords)
        st.code(chord_text, language=None)

        # ダウンロードボタン
        st.download_button(
            label="📥 テキストをダウンロード",
            data=chord_text,
            file_name=f"{audio.filename}_chords.txt",
            mime="text/plain",
        )
