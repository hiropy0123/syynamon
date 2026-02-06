"""音楽理論ユーティリティモジュール。

コード名の正規化、異名同音変換、ダイアトニックコード判定、
ローマ数字分析などを提供する。
"""

from utils.chord_templates import NOTE_NAMES

# 異名同音（エンハーモニック）マッピング: フラット表記 → シャープ表記
ENHARMONIC_MAP: dict[str, str] = {
    "Db": "C#",
    "Eb": "D#",
    "Fb": "E",
    "Gb": "F#",
    "Ab": "G#",
    "Bb": "A#",
    "Cb": "B",
    "E#": "F",
    "B#": "C",
}

# フラット系キーで使用するフラット表記マッピング: シャープ表記 → フラット表記
SHARP_TO_FLAT: dict[str, str] = {
    "C#": "Db",
    "D#": "Eb",
    "F#": "Gb",
    "G#": "Ab",
    "A#": "Bb",
}

# フラット系キー（フラット表記を優先するキー）
FLAT_KEYS: set[str] = {"F", "Bb", "Eb", "Ab", "Db", "Gb", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"}

# メジャースケールの音程パターン（半音数）
MAJOR_SCALE_INTERVALS: list[int] = [0, 2, 4, 5, 7, 9, 11]

# ナチュラルマイナースケールの音程パターン（半音数）
MINOR_SCALE_INTERVALS: list[int] = [0, 2, 3, 5, 7, 8, 10]

# ダイアトニックコードのタイプ（メジャーキー）
MAJOR_DIATONIC_TYPES: list[str] = ["", "m", "m", "", "", "m", "dim"]

# ダイアトニックコードのタイプ（マイナーキー）
MINOR_DIATONIC_TYPES: list[str] = ["m", "dim", "", "m", "m", "", ""]

# ローマ数字（メジャーキー）
MAJOR_ROMAN: list[str] = ["I", "ii", "iii", "IV", "V", "vi", "vii°"]

# ローマ数字（マイナーキー）
MINOR_ROMAN: list[str] = ["i", "ii°", "III", "iv", "v", "VI", "VII"]


def note_to_index(note: str) -> int:
    """音名をピッチクラスインデックス（0-11）に変換する。

    Args:
        note: 音名（例: "C", "C#", "Db"）

    Returns:
        ピッチクラスインデックス（C=0, C#=1, ..., B=11）

    Raises:
        ValueError: 不明な音名の場合
    """
    # 異名同音を正規化
    normalized = ENHARMONIC_MAP.get(note, note)
    if normalized in NOTE_NAMES:
        return NOTE_NAMES.index(normalized)
    raise ValueError(f"不明な音名: {note}")


def normalize_chord_name(chord: str) -> str:
    """コード名をシャープ表記に正規化する。

    Args:
        chord: コード名（例: "Dbm7", "Bbmaj7"）

    Returns:
        正規化されたコード名（例: "C#m7", "A#maj7"）
    """
    if not chord or chord == "N":
        return "N"

    # ルート音を抽出（1文字目 + オプションの#/b）
    if len(chord) > 1 and chord[1] in ("#", "b"):
        root = chord[:2]
        suffix = chord[2:]
    else:
        root = chord[0]
        suffix = chord[1:]

    # 異名同音を正規化
    normalized_root = ENHARMONIC_MAP.get(root, root)
    return f"{normalized_root}{suffix}"


def format_chord_for_key(chord: str, key: str) -> str:
    """キーに応じてコード名をフラット/シャープ表記に変換する。

    フラット系キーではフラット表記、それ以外ではシャープ表記を使用する。

    Args:
        chord: コード名（シャープ表記、例: "C#m7"）
        key: キー名（例: "F", "Bb", "Dm"）

    Returns:
        キーに適した表記のコード名
    """
    if not chord or chord == "N":
        return "N"

    if key not in FLAT_KEYS:
        return chord

    # ルート音を抽出
    if len(chord) > 1 and chord[1] == "#":
        root = chord[:2]
        suffix = chord[2:]
    else:
        return chord  # シャープがなければそのまま

    flat_root = SHARP_TO_FLAT.get(root)
    if flat_root:
        return f"{flat_root}{suffix}"
    return chord


def get_diatonic_chords(key: str, scale: str = "major") -> list[str]:
    """指定キーのダイアトニックコードを返す。

    Args:
        key: キー名（例: "C", "A"）
        scale: スケール（"major" または "minor"）

    Returns:
        ダイアトニックコード名のリスト（7個）
    """
    root_idx = note_to_index(key)

    if scale == "minor":
        intervals = MINOR_SCALE_INTERVALS
        chord_types = MINOR_DIATONIC_TYPES
    else:
        intervals = MAJOR_SCALE_INTERVALS
        chord_types = MAJOR_DIATONIC_TYPES

    chords = []
    for interval, chord_type in zip(intervals, chord_types):
        note_idx = (root_idx + interval) % 12
        note_name = NOTE_NAMES[note_idx]
        chords.append(f"{note_name}{chord_type}")

    return chords


def is_diatonic(chord: str, key: str, scale: str = "major") -> bool:
    """コードが指定キーのダイアトニックコードかどうか判定する。

    Args:
        chord: コード名（例: "Am7"）
        key: キー名（例: "C"）
        scale: スケール（"major" または "minor"）

    Returns:
        ダイアトニックコードであればTrue
    """
    if chord == "N":
        return False

    normalized = normalize_chord_name(chord)
    diatonic = get_diatonic_chords(key, scale)

    # ルート音とコードタイプを分離して比較
    for d_chord in diatonic:
        if normalized.startswith(d_chord):
            return True

    return False


def to_roman_numeral(chord: str, key: str, scale: str = "major") -> str:
    """コード名をローマ数字表記に変換する。

    Args:
        chord: コード名（例: "Am"）
        key: キー名（例: "C"）
        scale: スケール（"major" または "minor"）

    Returns:
        ローマ数字表記（例: "vi"）。該当しない場合は空文字列。
    """
    if chord == "N":
        return ""

    normalized = normalize_chord_name(chord)
    # ルート音を抽出
    if len(normalized) > 1 and normalized[1] == "#":
        chord_root = normalized[:2]
    else:
        chord_root = normalized[0]

    root_idx = note_to_index(key)

    if scale == "minor":
        intervals = MINOR_SCALE_INTERVALS
        roman = MINOR_ROMAN
    else:
        intervals = MAJOR_SCALE_INTERVALS
        roman = MAJOR_ROMAN

    try:
        chord_root_idx = note_to_index(chord_root)
    except ValueError:
        return ""

    relative = (chord_root_idx - root_idx) % 12
    if relative in intervals:
        degree = intervals.index(relative)
        return roman[degree]

    return ""
