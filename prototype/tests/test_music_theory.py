"""music_theory モジュールのテスト。"""

import pytest

from utils.music_theory import (
    format_chord_for_key,
    get_diatonic_chords,
    is_diatonic,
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
