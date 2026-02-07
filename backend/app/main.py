"""FastAPI アプリケーションエントリポイント。

CORS 設定、ルーターマウント、ライフスパンイベントを管理する。
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import analyze, lyrics, results, status
from app.api.websocket import progress
from app.config import get_settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """アプリケーションのライフスパンイベント。"""
    settings = get_settings()

    # アップロードディレクトリ確保
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)

    yield


app = FastAPI(
    title="Syynamon API",
    description="AI-powered chord recognition & lyrics transcription API",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS 設定
settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST API ルーター
app.include_router(analyze.router, prefix=settings.api_prefix, tags=["analyze"])
app.include_router(status.router, prefix=settings.api_prefix, tags=["status"])
app.include_router(results.router, prefix=settings.api_prefix, tags=["results"])
app.include_router(lyrics.router, prefix=settings.api_prefix, tags=["lyrics"])

# WebSocket ルーター
app.include_router(progress.router, tags=["websocket"])


@app.get("/health")
async def health_check() -> dict:
    """ヘルスチェックエンドポイント。"""
    return {"status": "ok"}
