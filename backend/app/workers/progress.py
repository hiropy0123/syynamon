"""Redis ベースの解析進捗トラッキング。

Celery ワーカーから進捗情報を Redis に書き込み、
API / WebSocket から読み取る。
"""

import json
import logging

from redis import Redis

from app.config import get_settings

logger = logging.getLogger(__name__)

# Redis キーのプレフィックスと TTL
_KEY_PREFIX = "syynamon:progress:"
_TTL_SECONDS = 3600  # 1時間で自動失効


def _get_redis() -> Redis:
    """Redis クライアントを取得する。"""
    settings = get_settings()
    return Redis.from_url(settings.redis_url, decode_responses=True)


def update_progress(
    job_id: str,
    step: str,
    step_number: int,
    total_steps: int,
    message: str,
) -> None:
    """解析進捗情報を Redis に保存する。

    Args:
        job_id: ジョブ ID
        step: 現在のステップ名
        step_number: 現在のステップ番号（1始まり）
        total_steps: 総ステップ数
        message: 表示用メッセージ
    """
    redis = _get_redis()
    data = {
        "step": step,
        "step_number": step_number,
        "total_steps": total_steps,
        "percent": int(step_number / total_steps * 100),
        "message": message,
    }
    redis.set(f"{_KEY_PREFIX}{job_id}", json.dumps(data), ex=_TTL_SECONDS)


def get_progress(job_id: str) -> dict | None:
    """解析進捗情報を Redis から取得する。

    Args:
        job_id: ジョブ ID

    Returns:
        進捗情報の辞書。存在しない場合は None。
    """
    redis = _get_redis()
    data = redis.get(f"{_KEY_PREFIX}{job_id}")
    if data is None:
        return None
    return json.loads(data)


def clear_progress(job_id: str) -> None:
    """進捗情報を削除する。

    Args:
        job_id: ジョブ ID
    """
    redis = _get_redis()
    redis.delete(f"{_KEY_PREFIX}{job_id}")
