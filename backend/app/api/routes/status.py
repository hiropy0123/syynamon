"""ジョブステータスエンドポイント。

GET /api/status/{job_id} — ジョブのステータスと進捗を返す。
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.db_models import AnalysisJob
from app.models.schemas import JobStatusResponse, ProgressInfo
from app.workers.progress import get_progress

router = APIRouter()


@router.get("/status/{job_id}", response_model=JobStatusResponse)
async def get_job_status(
    job_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> JobStatusResponse:
    """ジョブのステータスと進捗を返す。

    Args:
        job_id: ジョブ ID
        db: DB セッション

    Returns:
        ジョブステータスと進捗情報
    """
    result = await db.execute(
        select(AnalysisJob).where(AnalysisJob.id == job_id)
    )
    job = result.scalar_one_or_none()

    if job is None:
        raise HTTPException(status_code=404, detail="ジョブが見つかりません")

    # Redis から進捗情報を取得
    progress = None
    if job.status == "processing":
        progress_data = get_progress(str(job_id))
        if progress_data:
            progress = ProgressInfo(**progress_data)

    return JobStatusResponse(
        id=str(job.id),
        status=job.status,
        progress=progress,
        created_at=job.created_at.isoformat(),
        updated_at=job.updated_at.isoformat(),
        error_message=job.error_message,
    )
