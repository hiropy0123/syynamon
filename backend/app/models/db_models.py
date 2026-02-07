"""SQLAlchemy ORM モデル定義。

解析ジョブのライフサイクル管理と結果の永続化を行う。
"""

import uuid
from datetime import datetime

from sqlalchemy import BigInteger, ForeignKey, Index, String, Text, func
from sqlalchemy.dialects.postgresql import JSON, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.database import Base


class AnalysisJob(Base):
    """解析ジョブの状態管理テーブル。"""

    __tablename__ = "analysis_jobs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    status: Mapped[str] = mapped_column(String(20), default="queued")
    filename: Mapped[str] = mapped_column(String(255))
    file_path: Mapped[str] = mapped_column(String(512))
    file_size: Mapped[int] = mapped_column(BigInteger)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(default=func.now())
    updated_at: Mapped[datetime] = mapped_column(default=func.now(), onupdate=func.now())

    result: Mapped["AnalysisResult | None"] = relationship(back_populates="job")

    __table_args__ = (
        Index("ix_analysis_jobs_status", "status"),
        Index("ix_analysis_jobs_created_at", "created_at"),
    )


class AnalysisResult(Base):
    """解析結果テーブル。

    コード進行、ビート、キー、歌詞、楽曲構造などの解析データを保持する。
    JSON カラムで柔軟なネスト構造を格納する。
    """

    __tablename__ = "analysis_results"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    job_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("analysis_jobs.id"), unique=True
    )

    # 音声メタデータ
    duration_seconds: Mapped[float]
    sample_rate: Mapped[int]

    # 音楽解析結果
    key: Mapped[str] = mapped_column(String(10))
    scale: Mapped[str] = mapped_column(String(10))
    bpm: Mapped[float]
    beats: Mapped[list] = mapped_column(JSON)
    downbeats: Mapped[list] = mapped_column(JSON)
    chords: Mapped[list] = mapped_column(JSON)

    # オプション
    lyrics: Mapped[list | None] = mapped_column(JSON, nullable=True)
    structure: Mapped[list | None] = mapped_column(JSON, nullable=True)

    # 確信度メトリクス
    confidence: Mapped[dict] = mapped_column(JSON)

    # LLM 補正メタデータ
    llm_corrections_applied: Mapped[bool] = mapped_column(default=False)
    llm_corrections_count: Mapped[int] = mapped_column(default=0)

    created_at: Mapped[datetime] = mapped_column(default=func.now())

    job: Mapped["AnalysisJob"] = relationship(back_populates="result")
