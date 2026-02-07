"""ステータスエンドポイントのテスト。"""

import uuid

import pytest

from app.models.db_models import AnalysisJob


@pytest.mark.asyncio
async def test_get_status_not_found(client):
    """GET /api/status/{job_id} — 存在しないジョブ。"""
    fake_id = str(uuid.uuid4())
    response = await client.get(f"/api/status/{fake_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_status_queued(client, db_session):
    """GET /api/status/{job_id} — キューイング中のジョブ。"""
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

    response = await client.get(f"/api/status/{job_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "queued"
    assert data["progress"] is None
