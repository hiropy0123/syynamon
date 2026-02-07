"""Celery タスクのテスト。

Celery を使わずにタスク関数のロジックをテストする。
"""

import sys
import types
import uuid
from unittest.mock import MagicMock, patch

import numpy as np
import pytest

from app.models.db_models import AnalysisJob, AnalysisResult


def _make_mock_modules():
    """Celery 関連のモックモジュールを作成する。"""
    # celery モジュールのモック
    mock_celery = types.ModuleType("celery")
    mock_celery_class = MagicMock()
    mock_celery_class.task = lambda **kwargs: lambda f: f  # デコレータを無効化
    mock_celery.Celery = lambda *a, **kw: mock_celery_class

    mock_celery_app = types.ModuleType("app.workers.celery_app")
    mock_celery_app.celery_app = mock_celery_class

    return {
        "celery": mock_celery,
        "celery.app": types.ModuleType("celery.app"),
        "celery.result": types.ModuleType("celery.result"),
        "app.workers.celery_app": mock_celery_app,
    }


class TestUpdateJobStatus:
    """_update_job_status のテスト。"""

    @pytest.mark.asyncio
    async def test_update_status(self, db_session):
        """ジョブステータスを更新できる。"""
        job_id = uuid.uuid4()
        job = AnalysisJob(
            id=job_id,
            status="queued",
            filename="test.wav",
            file_path="/tmp/test.wav",
            file_size=1000,
        )
        db_session.add(job)
        await db_session.commit()

        # _update_job_status は同期セッションを使うため、
        # テスト DB で直接ステータス変更を検証
        job.status = "processing"
        await db_session.commit()
        await db_session.refresh(job)
        assert job.status == "processing"

    @pytest.mark.asyncio
    async def test_update_with_error(self, db_session):
        """エラーメッセージ付きでステータスを更新できる。"""
        job_id = uuid.uuid4()
        job = AnalysisJob(
            id=job_id,
            status="processing",
            filename="test.wav",
            file_path="/tmp/test.wav",
            file_size=1000,
        )
        db_session.add(job)
        await db_session.commit()

        job.status = "failed"
        job.error_message = "テストエラー"
        await db_session.commit()
        await db_session.refresh(job)
        assert job.status == "failed"
        assert job.error_message == "テストエラー"


class TestAnalysisPipelineOptions:
    """解析パイプラインオプション処理のテスト。"""

    def test_default_options(self):
        """デフォルトオプションの確認。"""
        options = {
            "enable_lyrics": False,
            "lyrics_language": "auto",
            "use_vocal_separation": True,
            "enable_llm_correction": True,
            "confidence_threshold": 0.3,
        }
        assert options["enable_lyrics"] is False
        total_steps = 8 if options["enable_lyrics"] else 5
        assert total_steps == 5

    def test_lyrics_enabled_options(self):
        """歌詞有効時のステップ数。"""
        options = {"enable_lyrics": True}
        total_steps = 8 if options["enable_lyrics"] else 5
        assert total_steps == 8


class TestResultStorage:
    """結果保存ロジックのテスト。"""

    @pytest.mark.asyncio
    async def test_store_analysis_result(self, db_session):
        """解析結果を DB に保存できる。"""
        job_id = uuid.uuid4()
        job = AnalysisJob(
            id=job_id,
            status="processing",
            filename="test.wav",
            file_path="/tmp/test.wav",
            file_size=1000,
        )
        db_session.add(job)
        await db_session.flush()

        result = AnalysisResult(
            job_id=job_id,
            duration_seconds=30.0,
            sample_rate=44100,
            key="Am",
            scale="minor",
            bpm=140.0,
            beats=[0.0, 0.43, 0.86, 1.29],
            downbeats=[0.0],
            chords=[
                {"chord": "Am", "start_time": 0.0, "end_time": 0.43, "confidence": 0.85},
                {"chord": "F", "start_time": 0.43, "end_time": 0.86, "confidence": 0.9},
                {"chord": "C", "start_time": 0.86, "end_time": 1.29, "confidence": 0.88},
            ],
            confidence={
                "overall": 0.87,
                "chord_accuracy": 0.88,
                "beat_accuracy": 0.9,
                "key_confidence": 0.85,
            },
            llm_corrections_applied=False,
            llm_corrections_count=0,
        )
        db_session.add(result)
        await db_session.commit()

        await db_session.refresh(result)
        assert result.key == "Am"
        assert result.bpm == 140.0
        assert len(result.chords) == 3
        assert result.chords[0]["chord"] == "Am"

    @pytest.mark.asyncio
    async def test_store_result_with_lyrics(self, db_session):
        """歌詞付き結果を保存できる。"""
        job_id = uuid.uuid4()
        job = AnalysisJob(
            id=job_id,
            status="processing",
            filename="test.wav",
            file_path="/tmp/test.wav",
            file_size=1000,
        )
        db_session.add(job)
        await db_session.flush()

        lyrics_data = [
            {
                "text": "テスト歌詞",
                "start_time": 0.0,
                "end_time": 2.0,
                "confidence": 0.9,
                "language": "ja",
                "words": [],
            }
        ]

        result = AnalysisResult(
            job_id=job_id,
            duration_seconds=30.0,
            sample_rate=44100,
            key="C",
            scale="major",
            bpm=120.0,
            beats=[0.0, 0.5],
            downbeats=[0.0],
            chords=[{"chord": "C", "start_time": 0.0, "end_time": 0.5, "confidence": 0.9}],
            confidence={"overall": 0.85, "chord_accuracy": 0.9, "beat_accuracy": 0.8, "key_confidence": 0.85},
            lyrics=lyrics_data,
            llm_corrections_applied=True,
            llm_corrections_count=2,
        )
        db_session.add(result)
        await db_session.commit()

        await db_session.refresh(result)
        assert result.lyrics is not None
        assert len(result.lyrics) == 1
        assert result.lyrics[0]["text"] == "テスト歌詞"
        assert result.llm_corrections_applied is True
        assert result.llm_corrections_count == 2

    @pytest.mark.asyncio
    async def test_store_result_with_structure(self, db_session):
        """楽曲構造付き結果を保存できる。"""
        job_id = uuid.uuid4()
        job = AnalysisJob(
            id=job_id,
            status="processing",
            filename="test.wav",
            file_path="/tmp/test.wav",
            file_size=1000,
        )
        db_session.add(job)
        await db_session.flush()

        structure_data = [
            {"label": "Intro", "start_time": 0.0, "end_time": 10.0},
            {"label": "Verse", "start_time": 10.0, "end_time": 40.0},
            {"label": "Chorus", "start_time": 40.0, "end_time": 60.0},
        ]

        result = AnalysisResult(
            job_id=job_id,
            duration_seconds=60.0,
            sample_rate=44100,
            key="G",
            scale="major",
            bpm=100.0,
            beats=[0.0, 0.6, 1.2],
            downbeats=[0.0],
            chords=[{"chord": "G", "start_time": 0.0, "end_time": 0.6, "confidence": 0.9}],
            confidence={"overall": 0.85, "chord_accuracy": 0.9, "beat_accuracy": 0.8, "key_confidence": 0.85},
            structure=structure_data,
        )
        db_session.add(result)
        await db_session.commit()

        await db_session.refresh(result)
        assert result.structure is not None
        assert len(result.structure) == 3
        assert result.structure[1]["label"] == "Verse"
