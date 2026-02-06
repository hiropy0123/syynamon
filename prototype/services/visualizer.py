"""可視化モジュール。

波形、クロマグラム、ビート位置、コード進行タイムラインを
matplotlib で描画する。
"""

import librosa
import librosa.display
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.figure import Figure
from numpy.typing import NDArray

from services.chord_analyzer import ChordSegment

# カラーパレット（コードタイプ別）
CHORD_COLORS: dict[str, str] = {
    "major": "#4A90D9",  # 青系（メジャー）
    "minor": "#D94A4A",  # 赤系（マイナー）
    "7th": "#D9A34A",  # オレンジ系（セブンス）
    "dim": "#7B4AD9",  # 紫系（ディミニッシュ）
    "aug": "#4AD9A3",  # 緑系（オーギュメント）
    "sus": "#A3A3A3",  # グレー（サスペンデッド）
    "N": "#E0E0E0",  # 薄グレー（無音）
}


def _get_chord_color(chord: str) -> str:
    """コード名に応じた色を返す。

    Args:
        chord: コード名

    Returns:
        カラーコード文字列
    """
    if chord == "N":
        return CHORD_COLORS["N"]
    if "dim" in chord:
        return CHORD_COLORS["dim"]
    if "aug" in chord:
        return CHORD_COLORS["aug"]
    if "sus" in chord:
        return CHORD_COLORS["sus"]
    if "m7" in chord or "m" in chord:
        # "m" が含まれるがメジャーセブンスではない場合
        # "Am7" → minor, "CM7" → major
        root_end = 2 if len(chord) > 1 and chord[1] == "#" else 1
        suffix = chord[root_end:]
        if suffix.startswith("m") or suffix.startswith("M7") is False and "m" in suffix:
            return CHORD_COLORS["minor"]
    if "7" in chord:
        return CHORD_COLORS["7th"]
    return CHORD_COLORS["major"]


def plot_waveform(
    y: NDArray[np.float32],
    sr: int,
    beats: list[float] | None = None,
) -> Figure:
    """波形とビート位置を描画する。

    Args:
        y: 音声波形データ
        sr: サンプリングレート
        beats: ビート位置（秒）のリスト（オプション）

    Returns:
        matplotlib Figure
    """
    fig, ax = plt.subplots(figsize=(14, 3))
    librosa.display.waveshow(y, sr=sr, ax=ax, alpha=0.6, color="#4A90D9")

    if beats:
        for beat in beats:
            ax.axvline(x=beat, color="#FF6B6B", alpha=0.3, linewidth=0.5)

    ax.set_xlabel("時間 (秒)")
    ax.set_ylabel("振幅")
    ax.set_title("波形")
    fig.tight_layout()
    return fig


def plot_chromagram(
    y: NDArray[np.float32],
    sr: int,
) -> Figure:
    """CQTクロマグラムを描画する。

    Args:
        y: 音声波形データ
        sr: サンプリングレート

    Returns:
        matplotlib Figure
    """
    fig, ax = plt.subplots(figsize=(14, 4))

    chroma = librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=512)
    img = librosa.display.specshow(
        chroma,
        y_axis="chroma",
        x_axis="time",
        ax=ax,
        hop_length=512,
        sr=sr,
        cmap="YlOrRd",
    )
    fig.colorbar(img, ax=ax, label="強度")
    ax.set_title("クロマグラム")
    fig.tight_layout()
    return fig


def plot_chord_timeline(
    chords: list[ChordSegment],
    duration: float,
) -> Figure:
    """コード進行タイムラインを描画する。

    Args:
        chords: コードセグメントのリスト
        duration: 楽曲の総秒数

    Returns:
        matplotlib Figure
    """
    fig, ax = plt.subplots(figsize=(14, 2))

    for seg in chords:
        color = _get_chord_color(seg.chord)
        width = seg.end_time - seg.start_time
        ax.barh(
            0,
            width,
            left=seg.start_time,
            height=0.8,
            color=color,
            alpha=0.7 + 0.3 * seg.confidence,
            edgecolor="white",
            linewidth=0.5,
        )
        # コード名をブロック中央に表示
        center = seg.start_time + width / 2
        if width > duration * 0.02:  # 狭すぎるブロックにはラベルを表示しない
            ax.text(
                center,
                0,
                seg.chord,
                ha="center",
                va="center",
                fontsize=9,
                fontweight="bold",
                color="white",
            )

    ax.set_xlim(0, duration)
    ax.set_ylim(-0.5, 0.5)
    ax.set_yticks([])
    ax.set_xlabel("時間 (秒)")
    ax.set_title("コード進行")
    fig.tight_layout()
    return fig


def format_chord_text(
    chords: list[ChordSegment],
    beats_per_bar: int = 4,
) -> str:
    """コード進行をテキスト形式でフォーマットする。

    Args:
        chords: コードセグメントのリスト
        beats_per_bar: 1小節あたりのビート数

    Returns:
        フォーマットされたコード進行テキスト
    """
    if not chords:
        return "コードが検出されませんでした"

    lines: list[str] = []
    current_line: list[str] = []

    for seg in chords:
        time_str = _format_time(seg.start_time)
        entry = f"{seg.chord:6s} ({time_str})"
        current_line.append(entry)

        # 4コードごとに改行
        if len(current_line) >= beats_per_bar:
            lines.append("| " + " | ".join(current_line) + " |")
            current_line = []

    # 残りを出力
    if current_line:
        lines.append("| " + " | ".join(current_line) + " |")

    return "\n".join(lines)


def _format_time(seconds: float) -> str:
    """秒数を mm:ss 形式に変換する。

    Args:
        seconds: 秒数

    Returns:
        フォーマットされた時刻文字列
    """
    m = int(seconds // 60)
    s = int(seconds % 60)
    return f"{m}:{s:02d}"
