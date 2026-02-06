"""コードテンプレート定義モジュール。

12音 × コードタイプのテンプレートを定義し、
クロマベクトルとのマッチングに使用する。
"""

import numpy as np
from numpy.typing import NDArray

# 12音の音名（シャープ表記）
NOTE_NAMES: list[str] = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B",
]

# コードタイプごとのテンプレート（ルート=C の場合）
# 各要素は12音のピッチクラスに対応する重み（0 or 1）
CHORD_TYPE_TEMPLATES: dict[str, list[int]] = {
    "":     [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],  # Major
    "m":    [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],  # Minor
    "7":    [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],  # Dominant 7th
    "m7":   [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0],  # Minor 7th
    "M7":   [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1],  # Major 7th
    "dim":  [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],  # Diminished
    "aug":  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],  # Augmented
    "sus4": [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0],  # Suspended 4th
    "sus2": [1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0],  # Suspended 2nd
}


def build_chord_templates() -> dict[str, NDArray[np.float64]]:
    """全キー × 全コードタイプのテンプレート辞書を構築する。

    Returns:
        コード名をキー、正規化された12次元クロマベクトルを値とする辞書。
        例: {"C": array([...]), "C#m": array([...]), ...}
    """
    templates: dict[str, NDArray[np.float64]] = {}

    for chord_type, base_template in CHORD_TYPE_TEMPLATES.items():
        base = np.array(base_template, dtype=np.float64)
        for i, note in enumerate(NOTE_NAMES):
            # ルート音の位置だけシフトして各キーのテンプレートを生成
            shifted = np.roll(base, i)
            # L2正規化（コサイン類似度計算用）
            norm = np.linalg.norm(shifted)
            if norm > 0:
                shifted = shifted / norm
            chord_name = f"{note}{chord_type}"
            templates[chord_name] = shifted

    return templates


# モジュールレベルでテンプレートを事前計算
CHORD_TEMPLATES: dict[str, NDArray[np.float64]] = build_chord_templates()


def get_chord_names() -> list[str]:
    """利用可能な全コード名のリストを返す。

    Returns:
        コード名のリスト（例: ["C", "C#", ..., "Bsus2"]）
    """
    return list(CHORD_TEMPLATES.keys())


def get_template_matrix() -> tuple[list[str], NDArray[np.float64]]:
    """テンプレート行列とコード名リストを返す。

    コサイン類似度の一括計算に使用する。

    Returns:
        (コード名リスト, テンプレート行列)
        テンプレート行列の形状は (コード数, 12)
    """
    names = list(CHORD_TEMPLATES.keys())
    matrix = np.array([CHORD_TEMPLATES[name] for name in names])
    return names, matrix
