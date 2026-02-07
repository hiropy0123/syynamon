"""初期テーブル作成: analysis_jobs, analysis_results

Revision ID: 001
Revises:
Create Date: 2026-02-07
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSON, UUID

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "analysis_jobs",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="queued"),
        sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("file_path", sa.String(512), nullable=False),
        sa.Column("file_size", sa.BigInteger, nullable=False),
        sa.Column("error_message", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_analysis_jobs_status", "analysis_jobs", ["status"])
    op.create_index("ix_analysis_jobs_created_at", "analysis_jobs", ["created_at"])

    op.create_table(
        "analysis_results",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "job_id",
            UUID(as_uuid=True),
            sa.ForeignKey("analysis_jobs.id"),
            unique=True,
            nullable=False,
        ),
        sa.Column("duration_seconds", sa.Float, nullable=False),
        sa.Column("sample_rate", sa.Integer, nullable=False),
        sa.Column("key", sa.String(10), nullable=False),
        sa.Column("scale", sa.String(10), nullable=False),
        sa.Column("bpm", sa.Float, nullable=False),
        sa.Column("beats", JSON, nullable=False),
        sa.Column("downbeats", JSON, nullable=False),
        sa.Column("chords", JSON, nullable=False),
        sa.Column("lyrics", JSON, nullable=True),
        sa.Column("structure", JSON, nullable=True),
        sa.Column("confidence", JSON, nullable=False),
        sa.Column("llm_corrections_applied", sa.Boolean, server_default="false", nullable=False),
        sa.Column("llm_corrections_count", sa.Integer, server_default="0", nullable=False),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("analysis_results")
    op.drop_table("analysis_jobs")
