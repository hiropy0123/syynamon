"""chord_analyzer モジュールのテスト。"""

from services.chord_analyzer import (
    ChordSegment,
    _chords_match,
    _ensemble_results,
    _merge_segments,
)


class TestChordsMatch:
    """コードマッチング判定のテスト。"""

    def test_exact_match(self) -> None:
        assert _chords_match("C", "C") is True

    def test_same_root_different_type(self) -> None:
        """同じルート音の異なるタイプはマッチとみなす。"""
        assert _chords_match("C", "Cm") is True
        assert _chords_match("Am", "Am7") is True

    def test_different_root(self) -> None:
        assert _chords_match("C", "D") is False
        assert _chords_match("Am", "Bm") is False


class TestEnsembleResults:
    """アンサンブル統合のテスト。"""

    def test_agreement_boosts_confidence(self) -> None:
        """両方一致 → 確信度が高くなること。"""
        essentia = [("C", 0.8)]
        librosa_r = [("C", 0.7)]
        result = _ensemble_results(essentia, librosa_r)
        assert result[0][0] == "C"
        assert result[0][1] > 0.7  # ブーストされる

    def test_disagreement_uses_higher_confidence(self) -> None:
        """不一致 → 確信度の高い方が採用されること。"""
        essentia = [("C", 0.9)]
        librosa_r = [("Am", 0.4)]
        result = _ensemble_results(essentia, librosa_r)
        assert result[0][0] == "C"

    def test_both_no_chord(self) -> None:
        """両方 N → N が返ること。"""
        essentia = [("N", 0.0)]
        librosa_r = [("N", 0.0)]
        result = _ensemble_results(essentia, librosa_r)
        assert result[0][0] == "N"


class TestMergeSegments:
    """セグメントマージのテスト。"""

    def test_merge_same_chords(self) -> None:
        """連続する同一コードがマージされること。"""
        segments = [
            ChordSegment("C", 0.0, 1.0, 0.8),
            ChordSegment("C", 1.0, 2.0, 0.9),
            ChordSegment("Am", 2.0, 3.0, 0.7),
        ]
        merged = _merge_segments(segments)
        assert len(merged) == 2
        assert merged[0].chord == "C"
        assert merged[0].start_time == 0.0
        assert merged[0].end_time == 2.0
        assert merged[1].chord == "Am"

    def test_no_merge_different_chords(self) -> None:
        """異なるコードはマージされないこと。"""
        segments = [
            ChordSegment("C", 0.0, 1.0, 0.8),
            ChordSegment("Am", 1.0, 2.0, 0.7),
            ChordSegment("F", 2.0, 3.0, 0.9),
        ]
        merged = _merge_segments(segments)
        assert len(merged) == 3

    def test_empty_segments(self) -> None:
        assert _merge_segments([]) == []
