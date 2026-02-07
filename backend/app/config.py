"""アプリケーション設定モジュール。

pydantic-settings を使用して環境変数 / .env ファイルから設定を読み込む。
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """アプリケーション全体の設定。"""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="SYYNAMON_",
        case_sensitive=False,
    )

    # --- Database ---
    database_url: str = "postgresql+asyncpg://syynamon:syynamon@localhost:5432/syynamon"
    database_url_sync: str = "postgresql://syynamon:syynamon@localhost:5432/syynamon"

    # --- Redis ---
    redis_url: str = "redis://localhost:6379/0"

    # --- Celery ---
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"

    # --- Audio Processing ---
    max_upload_size_mb: int = 50
    max_audio_duration_seconds: float = 600.0
    upload_dir: str = "/tmp/syynamon/uploads"
    default_sample_rate: int = 44100

    # --- ML Models ---
    whisper_model_size: str = "large-v3-turbo"
    whisper_compute_type: str = "int8"
    whisper_device: str = "cpu"

    # --- LLM Correction ---
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-5-20250929"
    llm_correction_enabled: bool = True
    llm_correction_confidence_threshold: float = 0.6

    # --- Device ---
    device: str = "cpu"

    # --- API ---
    api_prefix: str = "/api"
    cors_origins: list[str] = ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    """設定のシングルトンインスタンスを返す。"""
    return Settings()
