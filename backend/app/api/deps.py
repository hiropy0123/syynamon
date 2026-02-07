"""FastAPI 依存性注入モジュール。

DB セッション、Redis クライアントなどの共通依存性を提供する。
"""

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.database import get_async_session_factory


async def get_db() -> AsyncGenerator[AsyncSession]:
    """非同期 DB セッションを提供する。"""
    async with get_async_session_factory()() as session:
        yield session
