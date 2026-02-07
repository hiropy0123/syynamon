"""解析結果エンドポイントのテスト。"""

import uuid

import pytest

from app.models.db_models import AnalysisJob, AnalysisResult


@pytest.mark.asyncio
async def test_get_results_not_found(client):
    """GET /api/results/{job_id} — 存在しないジョブ。"""
    fake_id = str(uuid.uuid4())
    response = await client.get(f"/api/results/{fake_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_results_not_completed(client, db_session):
    """GET /api/results/{job_id} — 未完了ジョブ。"""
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

    response = await client.get(f"/api/results/{job_id}")
    assert response.status_code == 409


@pytest.mark.asyncio
async def test_get_results_completed(client, db_session):
    """GET /api/results/{job_id} — 完了ジョブの結果取得。"""
    job_id = uuid.uuid4()
    job = AnalysisJob(
        id=job_id,
        status="completed",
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
        key="C",
        scale="major",
        bpm=120.0,
        beats=[0.0, 0.5, 1.0],
        downbeats=[0.0],
        chords=[
            {"chord": "C", "start_time": 0.0, "end_time": 0.5, "confidence": 0.9},
            {"chord": "Am", "start_time": 0.5, "end_time": 1.0, "confidence": 0.85},
        ],
        confidence={
            "overall": 0.85,
            "chord_accuracy": 0.9,
            "beat_accuracy": 0.8,
            "key_confidence": 0.85,
        },
    )
    db_session.add(result)
    await db_session.commit()

    response = await client.get(f"/api/results/{job_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["metadata"]["key"] == "C"
    assert len(data["chords"]) == 2
    assert data["chords"][0]["chord"] == "C"
