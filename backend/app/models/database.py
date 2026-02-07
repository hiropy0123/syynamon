"""データベース接続・セッション管理モジュール。

SQLAlchemy 2.0 async エンジンとセッションファクトリを提供する。
"""

from collections.abc import AsyncGenerator
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    """全 ORM モデルの基底クラス。"""

    pass


@lru_cache
def get_async_engine():
    """非同期エンジンを生成する（FastAPI 用）。"""
    settings = get_settings()
    return create_async_engine(settings.database_url, echo=False)


@lru_cache
def get_sync_engine():
    """同期エンジンを生成する（Celery ワーカー / Alembic 用）。"""
    settings = get_settings()
    return create_engine(settings.database_url_sync, echo=False)


def get_async_session_factory():
    """非同期セッションファクトリを取得する（遅延初期化）。"""
    return async_sessionmaker(
        bind=get_async_engine(),
        class_=AsyncSession,
        expire_on_commit=False,
    )


def get_sync_session_factory():
    """同期セッションファクトリを取得する（遅延初期化）。"""
    return sessionmaker(
        bind=get_sync_engine(),
        class_=Session,
        expire_on_commit=False,
    )


async def get_async_session() -> AsyncGenerator[AsyncSession]:
    """FastAPI 依存性注入用の非同期セッションジェネレータ。"""
    async with get_async_session_factory()() as session:
        yield session


def get_sync_session() -> Session:
    """Celery ワーカー用の同期セッション。"""
    return get_sync_session_factory()()
