"""コードテンプレート定義モジュール。

12音 × コードタイプのテンプレートを定義し、
クロマベクトルとのマッチングに使用する。
基本コード（Stage 1）とテンションコード（Stage 2）を分離して管理する。
"""

import numpy as np
from numpy.typing import NDArray

# 12音の音名（シャープ表記）
NOTE_NAMES: list[str] = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B",
]

# --- Stage 1: 基本コードタイプ（ルート + トライアド + 7th） ---
# 各要素は12音のピッチクラスに対応する重み（0 or 1）
# ルート=C の場合: [C, C#, D, D#, E, F, F#, G, G#, A, A#, B]
CHORD_TYPE_TEMPLATES: dict[str, list[int]] = {
    # --- 基本トライアド ---
    "":     [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],  # Major (C-E-G)
    "m":    [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],  # Minor (C-Eb-G)
    "dim":  [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],  # Diminished (C-Eb-Gb)
    "aug":  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],  # Augmented (C-E-G#)
    "sus4": [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0],  # Suspended 4th (C-F-G)
    "sus2": [1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0],  # Suspended 2nd (C-D-G)
    # --- 7thコード ---
    "7":    [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],  # Dominant 7th (C-E-G-Bb)
    "m7":   [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0],  # Minor 7th (C-Eb-G-Bb)
    "M7":   [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1],  # Major 7th (C-E-G-B)
    "m7b5": [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0],  # Half-diminished (C-Eb-Gb-Bb)
    "dim7": [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],  # Diminished 7th (C-Eb-Gb-Bbb=A)
    # --- 6thコード ---
    "6":    [1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0],  # Major 6th (C-E-G-A)
    "m6":   [1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0],  # Minor 6th (C-Eb-G-A)
}

# --- Stage 2: テンションコードタイプ ---
# テンション音を含むコード。Stage 1で基本コードを確定後、
# 階層的検出（残差スペクトル解析）で使用する。
# 重みは構成音の相対的な重要度を反映（テンション音は0.7で倍音との区別を容易にする）
TENSION_CHORD_TYPE_TEMPLATES: dict[str, list[float]] = {
    # --- add9 系 ---
    #                C  C# D  D# E  F  F# G  G# A  A# B
    "add9":         [1, 0, .7, 0, 1, 0, 0, 1, 0, 0, 0, 0],  # C-E-G + D(9th)
    "madd9":        [1, 0, .7, 1, 0, 0, 0, 1, 0, 0, 0, 0],  # C-Eb-G + D(9th)
    # --- 9th 系（= 7th + 9th） ---
    "9":            [1, 0, .7, 0, 1, 0, 0, 1, 0, 0, 1, 0],  # C7 + D(9th)
    "m9":           [1, 0, .7, 1, 0, 0, 0, 1, 0, 0, 1, 0],  # Cm7 + D(9th)
    "M9":           [1, 0, .7, 0, 1, 0, 0, 1, 0, 0, 0, 1],  # CM7 + D(9th)
    # --- オルタード 9th ---
    "7b9":          [1, .7, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],  # C7 + Db(b9th)
    "7#9":          [1, 0, 0, .7, 1, 0, 0, 1, 0, 0, 1, 0],  # C7 + D#(#9th)
    # --- 11th 系（= 9th + 11th、ただし3rdは省略されることが多い） ---
    "11":           [1, 0, .5, 0, 0, .7, 0, 1, 0, 0, 1, 0],  # C7 + D(9th) + F(11th), 3rd省略
    "m11":          [1, 0, .5, 1, 0, .7, 0, 1, 0, 0, 1, 0],  # Cm7 + D(9th) + F(11th)
    # --- #11 ---
    "7#11":         [1, 0, .7, 0, 1, 0, .7, 1, 0, 0, 1, 0],  # C7 + D(9th) + F#(#11th)
    "M7#11":        [1, 0, .7, 0, 1, 0, .7, 1, 0, 0, 0, 1],  # CM7 + D(9th) + F#(#11th)
    # --- 13th 系（= 11th + 13th） ---
    "13":           [1, 0, .5, 0, 1, 0, 0, 1, 0, .7, 1, 0],  # C7 + A(13th)
    "m13":          [1, 0, .5, 1, 0, 0, 0, 1, 0, .7, 1, 0],  # Cm7 + A(13th)
}

# テンションコードから対応する基本コードへのマッピング
TENSION_TO_BASE: dict[str, str] = {
    "add9":  "",
    "madd9": "m",
    "9":     "7",
    "m9":    "m7",
    "M9":    "M7",
    "7b9":   "7",
    "7#9":   "7",
    "11":    "7",
    "m11":   "m7",
    "7#11":  "7",
    "M7#11": "M7",
    "13":    "7",
    "m13":   "m7",
}

# テンションタイプごとの追加テンション音のインデックス（ルート=0基準、半音数）
# Stage 2 の残差スペクトル検出で使用
TENSION_INTERVALS: dict[str, list[int]] = {
    "add9":  [2],          # 9th = M2
    "madd9": [2],          # 9th = M2
    "9":     [2],          # 9th
    "m9":    [2],          # 9th
    "M9":    [2],          # 9th
    "7b9":   [1],          # b9th = m2
    "7#9":   [3],          # #9th = A2
    "11":    [2, 5],       # 9th + 11th
    "m11":   [2, 5],       # 9th + 11th
    "7#11":  [2, 6],       # 9th + #11th
    "M7#11": [2, 6],       # 9th + #11th
    "13":    [2, 9],       # 9th + 13th（11thは省略）
    "m13":   [2, 9],       # 9th + 13th
}


def _build_templates(
    type_templates: dict[str, list[int] | list[float]],
) -> dict[str, NDArray[np.float64]]:
    """コードタイプテンプレート辞書から、全キー分のテンプレートを構築する。

    Args:
        type_templates: コードタイプ → ルート=C のテンプレート

    Returns:
        コード名をキー、正規化された12次元クロマベクトルを値とする辞書。
    """
    templates: dict[str, NDArray[np.float64]] = {}

    for chord_type, base_template in type_templates.items():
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


def build_chord_templates() -> dict[str, NDArray[np.float64]]:
    """Stage 1 用: 基本コード（トライアド + 7th + 6th）のテンプレート辞書を構築する。

    Returns:
        コード名をキー、正規化された12次元クロマベクトルを値とする辞書。
        例: {"C": array([...]), "C#m": array([...]), ...}
    """
    return _build_templates(CHORD_TYPE_TEMPLATES)


def build_tension_templates() -> dict[str, NDArray[np.float64]]:
    """Stage 2 用: テンションコードのテンプレート辞書を構築する。

    Returns:
        コード名をキー、正規化された12次元クロマベクトルを値とする辞書。
        例: {"Cadd9": array([...]), "C9": array([...]), ...}
    """
    return _build_templates(TENSION_CHORD_TYPE_TEMPLATES)


# モジュールレベルでテンプレートを事前計算
CHORD_TEMPLATES: dict[str, NDArray[np.float64]] = build_chord_templates()
TENSION_TEMPLATES: dict[str, NDArray[np.float64]] = build_tension_templates()


def get_chord_names() -> list[str]:
    """Stage 1 で利用可能な全コード名のリストを返す。

    Returns:
        コード名のリスト（例: ["C", "C#", ..., "Bm6"]）
    """
    return list(CHORD_TEMPLATES.keys())


def get_tension_chord_names() -> list[str]:
    """Stage 2 で利用可能なテンションコード名のリストを返す。

    Returns:
        テンションコード名のリスト（例: ["Cadd9", "C9", ..., "Bm13"]）
    """
    return list(TENSION_TEMPLATES.keys())


def get_template_matrix() -> tuple[list[str], NDArray[np.float64]]:
    """Stage 1 テンプレート行列とコード名リストを返す。

    コサイン類似度の一括計算に使用する。

    Returns:
        (コード名リスト, テンプレート行列)
        テンプレート行列の形状は (コード数, 12)
    """
    names = list(CHORD_TEMPLATES.keys())
    matrix = np.array([CHORD_TEMPLATES[name] for name in names])
    return names, matrix


def get_tension_template_matrix() -> tuple[list[str], NDArray[np.float64]]:
    """Stage 2 テンションテンプレート行列とコード名リストを返す。

    Returns:
        (テンションコード名リスト, テンプレート行列)
        テンプレート行列の形状は (テンションコード数, 12)
    """
    names = list(TENSION_TEMPLATES.keys())
    matrix = np.array([TENSION_TEMPLATES[name] for name in names])
    return names, matrix
