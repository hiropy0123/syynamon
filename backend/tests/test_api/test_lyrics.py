"""歌詞エンドポイントのテスト。"""

import uuid

import pytest

from app.models.db_models import AnalysisJob, AnalysisResult


@pytest.mark.asyncio
async def test_get_lyrics_not_found(client):
    """GET /api/lyrics/{job_id} — 存在しないジョブ。"""
    fake_id = str(uuid.uuid4())
    response = await client.get(f"/api/lyrics/{fake_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_lyrics_no_lyrics(client, db_session):
    """GET /api/lyrics/{job_id} — 歌詞なしの結果。"""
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
        chords=[{"chord": "C", "start_time": 0.0, "end_time": 1.0, "confidence": 0.9}],
        confidence={"overall": 0.85, "chord_accuracy": 0.9, "beat_accuracy": 0.8, "key_confidence": 0.85},
        lyrics=None,
    )
    db_session.add(result)
    await db_session.commit()

    response = await client.get(f"/api/lyrics/{job_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_lyrics_success(client, db_session):
    """GET /api/lyrics/{job_id} — 歌詞取得成功。"""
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

    lyrics_data = [
        {
            "text": "こんにちは",
            "start_time": 0.0,
            "end_time": 2.0,
            "confidence": 0.95,
            "language": "ja",
            "words": [
                {"word": "こんにちは", "start_time": 0.0, "end_time": 1.5, "confidence": 0.95}
            ],
        },
        {
            "text": "世界",
            "start_time": 2.0,
            "end_time": 4.0,
            "confidence": 0.9,
            "language": "ja",
            "words": [],
        },
    ]

    result = AnalysisResult(
        job_id=job_id,
        duration_seconds=30.0,
        sample_rate=44100,
        key="C",
        scale="major",
        bpm=120.0,
        beats=[0.0, 0.5, 1.0],
        downbeats=[0.0],
        chords=[{"chord": "C", "start_time": 0.0, "end_time": 1.0, "confidence": 0.9}],
        confidence={"overall": 0.85, "chord_accuracy": 0.9, "beat_accuracy": 0.8, "key_confidence": 0.85},
        lyrics=lyrics_data,
    )
    db_session.add(result)
    await db_session.commit()

    response = await client.get(f"/api/lyrics/{job_id}")
    assert response.status_code == 200

    data = response.json()
    assert data["language"] == "ja"
    assert len(data["segments"]) == 2
    assert data["segments"][0]["text"] == "こんにちは"
    assert "こんにちは" in data["text"]


@pytest.mark.asyncio
async def test_update_lyrics(client, db_session):
    """POST /api/lyrics/{job_id} — 歌詞の手動編集。"""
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
        chords=[{"chord": "C", "start_time": 0.0, "end_time": 1.0, "confidence": 0.9}],
        confidence={"overall": 0.85, "chord_accuracy": 0.9, "beat_accuracy": 0.8, "key_confidence": 0.85},
        lyrics=None,
    )
    db_session.add(result)
    await db_session.commit()

    response = await client.post(
        f"/api/lyrics/{job_id}",
        json={"text": "修正した歌詞\n2行目", "language": "ja"},
    )
    assert response.status_code == 200

    data = response.json()
    assert len(data["segments"]) == 2
    assert data["segments"][0]["text"] == "修正した歌詞"
    assert data["language"] == "ja"


@pytest.mark.asyncio
async def test_update_lyrics_no_result(client, db_session):
    """POST /api/lyrics/{job_id} — 解析結果がない場合。"""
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

    response = await client.post(
        f"/api/lyrics/{job_id}",
        json={"text": "テスト", "language": "ja"},
    )
    assert response.status_code == 404
