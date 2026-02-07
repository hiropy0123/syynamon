"""music_theory モジュールのテスト。"""

import pytest

from utils.music_theory import (
    extract_chord_root_and_type,
    format_chord_for_key,
    get_base_chord_type,
    get_chord_function_degree,
    get_diatonic_chords,
    is_diatonic,
    is_tension_valid,
    normalize_chord_name,
    note_to_index,
    to_roman_numeral,
)


class TestNoteToIndex:
    """音名→インデックス変換のテスト。"""

    def test_c_is_zero(self) -> None:
        assert note_to_index("C") == 0

    def test_sharp_notes(self) -> None:
        assert note_to_index("C#") == 1
        assert note_to_index("F#") == 6

    def test_flat_notes(self) -> None:
        """フラット表記が正しくシャープに変換されること。"""
        assert note_to_index("Db") == 1
        assert note_to_index("Bb") == 10

    def test_invalid_note(self) -> None:
        with pytest.raises(ValueError):
            note_to_index("X")


class TestNormalizeChordName:
    """コード名正規化のテスト。"""

    def test_sharp_unchanged(self) -> None:
        assert normalize_chord_name("C#m7") == "C#m7"

    def test_flat_to_sharp(self) -> None:
        assert normalize_chord_name("Dbm7") == "C#m7"
        assert normalize_chord_name("Bb") == "A#"

    def test_no_chord(self) -> None:
        assert normalize_chord_name("N") == "N"
        assert normalize_chord_name("") == "N"


class TestFormatChordForKey:
    """キーに応じたコード表記変換のテスト。"""

    def test_flat_key_uses_flats(self) -> None:
        assert format_chord_for_key("A#", "F") == "Bb"
        assert format_chord_for_key("D#m", "Bb") == "Ebm"

    def test_sharp_key_keeps_sharps(self) -> None:
        assert format_chord_for_key("C#m", "A") == "C#m"

    def test_no_chord(self) -> None:
        assert format_chord_for_key("N", "F") == "N"


class TestGetDiatonicChords:
    """ダイアトニックコードのテスト。"""

    def test_c_major(self) -> None:
        chords = get_diatonic_chords("C", "major")
        assert chords == ["C", "Dm", "Em", "F", "G", "Am", "Bdim"]

    def test_a_minor(self) -> None:
        chords = get_diatonic_chords("A", "minor")
        assert chords == ["Am", "Bdim", "C", "Dm", "Em", "F", "G"]

    def test_g_major(self) -> None:
        chords = get_diatonic_chords("G", "major")
        assert chords[0] == "G"
        assert len(chords) == 7


class TestIsDiatonic:
    """ダイアトニック判定のテスト。"""

    def test_diatonic_chord(self) -> None:
        assert is_diatonic("Am", "C", "major") is True
        assert is_diatonic("G", "C", "major") is True

    def test_non_diatonic_chord(self) -> None:
        assert is_diatonic("Bb", "C", "major") is False

    def test_no_chord(self) -> None:
        assert is_diatonic("N", "C", "major") is False


class TestToRomanNumeral:
    """ローマ数字変換のテスト。"""

    def test_c_major_chords(self) -> None:
        assert to_roman_numeral("C", "C", "major") == "I"
        assert to_roman_numeral("Dm", "C", "major") == "ii"
        assert to_roman_numeral("Am", "C", "major") == "vi"
        assert to_roman_numeral("G", "C", "major") == "V"

    def test_non_diatonic(self) -> None:
        assert to_roman_numeral("Bb", "C", "major") == ""

    def test_no_chord(self) -> None:
        assert to_roman_numeral("N", "C", "major") == ""


class TestExtractChordRootAndType:
    """コードルート・タイプ分離のテスト。"""

    def test_simple_major(self) -> None:
        assert extract_chord_root_and_type("C") == ("C", "")

    def test_minor(self) -> None:
        assert extract_chord_root_and_type("Am") == ("A", "m")

    def test_sharp_chord(self) -> None:
        assert extract_chord_root_and_type("C#m7") == ("C#", "m7")

    def test_flat_chord(self) -> None:
        assert extract_chord_root_and_type("Bb7") == ("Bb", "7")

    def test_tension_chord(self) -> None:
        assert extract_chord_root_and_type("G9") == ("G", "9")
        assert extract_chord_root_and_type("Dm9") == ("D", "m9")
        assert extract_chord_root_and_type("Cadd9") == ("C", "add9")

    def test_no_chord(self) -> None:
        assert extract_chord_root_and_type("N") == ("", "")
        assert extract_chord_root_and_type("") == ("", "")


class TestGetBaseChordType:
    """テンション→基本コード変換のテスト。"""

    def test_9th_base(self) -> None:
        assert get_base_chord_type("9") == "7"
        assert get_base_chord_type("m9") == "m7"
        assert get_base_chord_type("M9") == "M7"

    def test_add9_base(self) -> None:
        assert get_base_chord_type("add9") == ""

    def test_altered_base(self) -> None:
        assert get_base_chord_type("7b9") == "7"
        assert get_base_chord_type("7#9") == "7"
        assert get_base_chord_type("7#11") == "7"

    def test_unknown_type(self) -> None:
        assert get_base_chord_type("unknown") is None


class TestGetChordFunctionDegree:
    """コード機能度数のテスト。"""

    def test_tonic(self) -> None:
        assert get_chord_function_degree("C", "C", "major") == 0

    def test_dominant(self) -> None:
        assert get_chord_function_degree("G", "C", "major") == 4

    def test_subdominant(self) -> None:
        assert get_chord_function_degree("F", "C", "major") == 3

    def test_non_diatonic(self) -> None:
        """キー外の音はNone。"""
        assert get_chord_function_degree("C#", "C", "major") is None

    def test_minor_key(self) -> None:
        assert get_chord_function_degree("A", "A", "minor") == 0
        assert get_chord_function_degree("E", "A", "minor") == 4


class TestIsTensionValid:
    """テンション妥当性判定のテスト。"""

    def test_dominant_9th_is_valid(self) -> None:
        """ドミナント7th上の9thは妥当。"""
        score = is_tension_valid("9", "7", "G", "C", "major")
        assert score >= 0.8  # V度 → 高スコア

    def test_dominant_b9_is_valid(self) -> None:
        """ドミナント7th上のb9は妥当。"""
        score = is_tension_valid("7b9", "7", "G", "C", "major")
        assert score >= 0.8

    def test_minor7_9th_is_valid(self) -> None:
        """マイナー7th上の9thは妥当。"""
        score = is_tension_valid("m9", "m7", "D", "C", "major")
        assert score >= 0.5

    def test_tonic_add9_moderate(self) -> None:
        """トニック上のadd9は中程度。"""
        score = is_tension_valid("add9", "", "C", "C", "major")
        assert 0.3 <= score <= 0.8

    def test_invalid_tension_low_score(self) -> None:
        """理論的に一般的でないテンションは低スコア。"""
        # マイナー7th上に7b9は許容されない
        score = is_tension_valid("7b9", "m7", "D", "C", "major")
        assert score <= 0.3

    def test_non_diatonic_root(self) -> None:
        """キー外のルート音では低めのスコア。"""
        score = is_tension_valid("9", "7", "C#", "C", "major")
        assert score <= 0.5
