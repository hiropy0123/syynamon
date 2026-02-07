"""Pydantic スキーマのテスト。"""

import pytest
from pydantic import ValidationError

from app.models.schemas import (
    AnalysisResultResponse,
    AudioMetadata,
    ChordSegmentSchema,
    ConfidenceMetrics,
    JobCreatedResponse,
    JobStatusResponse,
    LyricsUpdateRequest,
    ProgressInfo,
)


class TestChordSegmentSchema:
    """ChordSegmentSchema のテスト。"""

    def test_valid_chord_segment(self):
        seg = ChordSegmentSchema(
            chord="Am7",
            start_time=0.0,
            end_time=1.5,
            confidence=0.85,
        )
        assert seg.chord == "Am7"
        assert seg.confidence == 0.85

    def test_serialization(self):
        seg = ChordSegmentSchema(
            chord="C",
            start_time=0.0,
            end_time=2.0,
            confidence=0.9,
        )
        data = seg.model_dump()
        assert data["chord"] == "C"
        assert data["start_time"] == 0.0


class TestJobStatusResponse:
    """JobStatusResponse のテスト。"""

    def test_without_progress(self):
        resp = JobStatusResponse(
            id="test-id",
            status="queued",
            created_at="2026-01-01T00:00:00",
            updated_at="2026-01-01T00:00:00",
        )
        assert resp.progress is None

    def test_with_progress(self):
        progress = ProgressInfo(
            step="chord_recognize",
            step_number=4,
            total_steps=8,
            percent=50,
            message="コードを解析中...",
        )
        resp = JobStatusResponse(
            id="test-id",
            status="processing",
            progress=progress,
            created_at="2026-01-01T00:00:00",
            updated_at="2026-01-01T00:00:00",
        )
        assert resp.progress.percent == 50


class TestLyricsUpdateRequest:
    """LyricsUpdateRequest のテスト。"""

    def test_valid_request(self):
        req = LyricsUpdateRequest(text="こんにちは\n世界")
        assert req.language == "auto"

    def test_with_language(self):
        req = LyricsUpdateRequest(text="Hello", language="en")
        assert req.language == "en"

    def test_invalid_language(self):
        with pytest.raises(ValidationError):
            LyricsUpdateRequest(text="Hello", language="invalid")


class TestAnalysisResultResponse:
    """AnalysisResultResponse のテスト。"""

    def test_full_response(self):
        resp = AnalysisResultResponse(
            id="test-id",
            status="completed",
            created_at="2026-01-01T00:00:00",
            metadata=AudioMetadata(
                filename="test.mp3",
                duration_seconds=180.0,
                sample_rate=44100,
                key="C",
                scale="major",
                bpm=120.0,
            ),
            chords=[
                ChordSegmentSchema(chord="C", start_time=0.0, end_time=2.0, confidence=0.9),
            ],
            beats=[0.0, 0.5, 1.0, 1.5, 2.0],
            downbeats=[0.0, 2.0],
            confidence=ConfidenceMetrics(
                overall=0.85,
                chord_accuracy=0.9,
                beat_accuracy=0.8,
                key_confidence=0.85,
            ),
        )
        assert resp.metadata.key == "C"
        assert len(resp.chords) == 1


class TestJobCreatedResponse:
    """JobCreatedResponse のテスト。"""

    def test_default_status(self):
        resp = JobCreatedResponse(id="abc-123")
        assert resp.status == "queued"
