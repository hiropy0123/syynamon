"""Celery アプリケーション設定。

Redis をブローカーおよび結果バックエンドとして使用する。
"""

from celery import Celery

from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "syynamon",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)

celery_app.conf.update(
    # シリアライザ
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    # タイムゾーン
    timezone="Asia/Tokyo",
    enable_utc=True,
    # タスク設定
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    # 結果の有効期限（1時間）
    result_expires=3600,
    # タスクモジュール
    include=["app.workers.tasks"],
)
