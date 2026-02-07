"""テスト共通フィクスチャ。

テスト用 DB、FastAPI TestClient、モック Redis、サンプル音声データを提供する。
"""

from collections.abc import AsyncGenerator
from unittest.mock import MagicMock, patch

import numpy as np
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.main import app
from app.models.database import Base


# --- テスト用インメモリ DB ---


@pytest.fixture
async def async_engine():
    """テスト用非同期エンジン（SQLite インメモリ）。"""
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture
async def db_session(async_engine) -> AsyncGenerator[AsyncSession]:
    """テスト用非同期 DB セッション。"""
    session_factory = async_sessionmaker(
        bind=async_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    async with session_factory() as session:
        yield session


@pytest.fixture
def sync_engine():
    """テスト用同期エンジン（SQLite インメモリ）。"""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture
def sync_session(sync_engine) -> Session:
    """テスト用同期 DB セッション。"""
    session_factory = sessionmaker(bind=sync_engine)
    session = session_factory()
    yield session
    session.close()


# --- FastAPI TestClient ---


@pytest.fixture
async def client(db_session) -> AsyncGenerator[AsyncClient]:
    """テスト用 HTTP クライアント。"""

    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        yield client

    app.dependency_overrides.clear()


# --- モック Redis ---


@pytest.fixture
def mock_redis():
    """モック Redis クライアント。"""
    mock = MagicMock()
    mock.get.return_value = None
    mock.set.return_value = True
    return mock


# --- サンプル音声データ ---


@pytest.fixture
def sample_audio():
    """テスト用のサイン波音声データ（1秒、440Hz）。"""
    sr = 44100
    t = np.linspace(0, 1.0, sr, endpoint=False)
    y = np.sin(2 * np.pi * 440 * t).astype(np.float32)
    return y, sr


@pytest.fixture
def sample_audio_chord():
    """テスト用の C メジャーコード音声データ（2秒）。

    C (261.63Hz) + E (329.63Hz) + G (392.00Hz)
    """
    sr = 44100
    duration = 2.0
    t = np.linspace(0, duration, int(sr * duration), endpoint=False)
    y = (
        np.sin(2 * np.pi * 261.63 * t)
        + np.sin(2 * np.pi * 329.63 * t)
        + np.sin(2 * np.pi * 392.00 * t)
    ).astype(np.float32)
    y = y / np.max(np.abs(y))  # 正規化
    return y, sr
