"""解析エンドポイントのテスト。"""

import io
import sys
import types
from unittest.mock import MagicMock, patch

import numpy as np
import pytest
import soundfile as sf


def _create_test_wav() -> bytes:
    """テスト用の WAV バイトデータを生成する。"""
    sr = 44100
    duration = 0.5
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    y = np.sin(2 * np.pi * 440 * t).astype(np.float32)

    buf = io.BytesIO()
    sf.write(buf, y, sr, format="WAV")
    buf.seek(0)
    return buf.read()


@pytest.mark.asyncio
async def test_analyze_upload(client):
    """POST /api/analyze — WAV ファイルのアップロードと解析開始。"""
    wav_data = _create_test_wav()

    # Celery がインストールされていないテスト環境用にモックモジュールを作成
    mock_task = MagicMock()
    mock_task.delay.return_value = None
    mock_tasks_module = types.ModuleType("app.workers.tasks")
    mock_tasks_module.analyze_pipeline = mock_task

    with patch.dict(sys.modules, {"app.workers.tasks": mock_tasks_module}):
        response = await client.post(
            "/api/analyze",
            files={"file": ("test.wav", wav_data, "audio/wav")},
            data={"enable_lyrics": "false"},
        )

    assert response.status_code == 202
    data = response.json()
    assert data["status"] == "queued"
    assert "id" in data
    mock_task.delay.assert_called_once()


@pytest.mark.asyncio
async def test_analyze_invalid_format(client):
    """POST /api/analyze — 非対応フォーマットのエラー。"""
    response = await client.post(
        "/api/analyze",
        files={"file": ("test.txt", b"not audio", "text/plain")},
    )
    assert response.status_code == 400
    assert "非対応フォーマット" in response.json()["detail"]


@pytest.mark.asyncio
async def test_analyze_no_filename(client):
    """POST /api/analyze — ファイル名なしのエラー。"""
    response = await client.post(
        "/api/analyze",
        files={"file": ("", b"", "audio/wav")},
    )
    # FastAPI は空ファイル名を 400 または 422 で拒否する可能性がある
    assert response.status_code in (400, 422)
