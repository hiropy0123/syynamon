"""lyrics_transcriber モジュールのテスト。

ボーカル分離・文字起こしの外部モデル依存部分は mock し、
データ変換・フォーマットロジックをテストする。
"""

import numpy as np

from services.lyrics_transcriber import (
    LyricSegment,
    TranscriptionResult,
    WordSegment,
    _format_timestamp,
    _format_timestamp_srt,
    _resample_for_whisper,
    format_lyrics_srt,
    format_lyrics_text,
)


class TestFormatTimestamp:
    """タイムスタンプフォーマットのテスト。"""

    def test_zero(self) -> None:
        assert _format_timestamp(0.0) == "00:00"

    def test_seconds_only(self) -> None:
        assert _format_timestamp(30.0) == "00:30"

    def test_minutes_and_seconds(self) -> None:
        assert _format_timestamp(125.0) == "02:05"

    def test_fractional_seconds(self) -> None:
        """小数点以下は切り捨て。"""
        assert _format_timestamp(65.7) == "01:05"


class TestFormatTimestampSrt:
    """SRT タイムスタンプフォーマットのテスト。"""

    def test_zero(self) -> None:
        assert _format_timestamp_srt(0.0) == "00:00:00,000"

    def test_with_millis(self) -> None:
        assert _format_timestamp_srt(3661.5) == "01:01:01,500"

    def test_basic(self) -> None:
        assert _format_timestamp_srt(62.5) == "00:01:02,500"


class TestResampleForWhisper:
    """Whisper 用リサンプリングのテスト。"""

    def test_already_16k(self) -> None:
        """16kHz の場合はそのまま返す。"""
        y = np.zeros(16000, dtype=np.float32)
        result = _resample_for_whisper(y, 16000)
        assert result is y

    def test_resample_44100_to_16000(self) -> None:
        """44100Hz → 16000Hz にリサンプリング。"""
        y = np.random.randn(44100).astype(np.float32)
        result = _resample_for_whisper(y, 44100)
        # 期待される長さ: 44100 * (16000/44100) ≈ 16000
        assert abs(len(result) - 16000) < 100


class TestFormatLyricsText:
    """歌詞テキストフォーマットのテスト。"""

    def test_basic_format(self) -> None:
        result = TranscriptionResult(
            segments=[
                LyricSegment(
                    text="こんにちは",
                    start_time=0.0,
                    end_time=2.0,
                    confidence=0.9,
                    language="ja",
                    words=[],
                ),
                LyricSegment(
                    text="世界",
                    start_time=2.5,
                    end_time=4.0,
                    confidence=0.85,
                    language="ja",
                    words=[],
                ),
            ],
            language="ja",
            language_probability=0.95,
            duration=4.0,
            text="こんにちは\n世界",
        )
        text = format_lyrics_text(result)
        assert "[00:00] こんにちは" in text
        assert "[00:02] 世界" in text

    def test_empty_segments(self) -> None:
        result = TranscriptionResult(
            segments=[],
            language="ja",
            language_probability=0.0,
            duration=0.0,
            text="",
        )
        assert format_lyrics_text(result) == ""


class TestFormatLyricsSrt:
    """SRT フォーマットのテスト。"""

    def test_srt_format(self) -> None:
        result = TranscriptionResult(
            segments=[
                LyricSegment(
                    text="Hello world",
                    start_time=1.0,
                    end_time=3.5,
                    confidence=0.9,
                    language="en",
                    words=[],
                ),
            ],
            language="en",
            language_probability=0.98,
            duration=5.0,
            text="Hello world",
        )
        srt = format_lyrics_srt(result)
        lines = srt.strip().split("\n")
        assert lines[0] == "1"
        assert "00:00:01,000 --> 00:00:03,500" in lines[1]
        assert lines[2] == "Hello world"

    def test_multiple_segments(self) -> None:
        result = TranscriptionResult(
            segments=[
                LyricSegment(
                    text="First line",
                    start_time=0.0,
                    end_time=2.0,
                    confidence=0.9,
                    language="en",
                    words=[],
                ),
                LyricSegment(
                    text="Second line",
                    start_time=3.0,
                    end_time=5.0,
                    confidence=0.85,
                    language="en",
                    words=[],
                ),
            ],
            language="en",
            language_probability=0.95,
            duration=5.0,
            text="First line\nSecond line",
        )
        srt = format_lyrics_srt(result)
        assert "1\n" in srt
        assert "2\n" in srt
        assert "First line" in srt
        assert "Second line" in srt


class TestWordSegment:
    """WordSegment データクラスのテスト。"""

    def test_create(self) -> None:
        word = WordSegment(
            word="こんにちは",
            start_time=0.0,
            end_time=1.0,
            confidence=0.95,
        )
        assert word.word == "こんにちは"
        assert word.start_time == 0.0
        assert word.end_time == 1.0
        assert word.confidence == 0.95


class TestLyricSegment:
    """LyricSegment データクラスのテスト。"""

    def test_create_with_words(self) -> None:
        words = [
            WordSegment(word="Hello", start_time=0.0, end_time=0.5, confidence=0.9),
            WordSegment(word="world", start_time=0.5, end_time=1.0, confidence=0.85),
        ]
        seg = LyricSegment(
            text="Hello world",
            start_time=0.0,
            end_time=1.0,
            confidence=0.87,
            language="en",
            words=words,
        )
        assert len(seg.words) == 2
        assert seg.words[0].word == "Hello"

    def test_default_empty_words(self) -> None:
        seg = LyricSegment(
            text="test",
            start_time=0.0,
            end_time=1.0,
            confidence=0.9,
            language="en",
        )
        assert seg.words == []


class TestTranscriptionResult:
    """TranscriptionResult データクラスのテスト。"""

    def test_create(self) -> None:
        result = TranscriptionResult(
            segments=[],
            language="ja",
            language_probability=0.95,
            duration=120.0,
            text="",
        )
        assert result.language == "ja"
        assert result.duration == 120.0
