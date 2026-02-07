"""解析結果エンドポイント。

GET /api/results/{job_id} — 完了した解析結果を返す。
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_db
from app.models.db_models import AnalysisJob
from app.models.schemas import (
    AnalysisResultResponse,
    AudioMetadata,
    ChordSegmentSchema,
    ConfidenceMetrics,
    LyricSegmentSchema,
    StructureSegmentSchema,
    WordSegmentSchema,
)

router = APIRouter()


@router.get("/results/{job_id}", response_model=AnalysisResultResponse)
async def get_results(
    job_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> AnalysisResultResponse:
    """完了した解析結果を返す。

    Args:
        job_id: ジョブ ID
        db: DB セッション

    Returns:
        解析結果
    """
    stmt = (
        select(AnalysisJob)
        .where(AnalysisJob.id == job_id)
        .options(selectinload(AnalysisJob.result))
    )
    db_result = await db.execute(stmt)
    job = db_result.scalar_one_or_none()

    if job is None:
        raise HTTPException(status_code=404, detail="ジョブが見つかりません")

    if job.status != "completed":
        raise HTTPException(
            status_code=409,
            detail=f"解析が完了していません（現在のステータス: {job.status}）",
        )

    if job.result is None:
        raise HTTPException(status_code=404, detail="解析結果が見つかりません")

    result = job.result

    # コードセグメント
    chords = [ChordSegmentSchema(**c) for c in result.chords]

    # 歌詞セグメント
    lyrics = None
    if result.lyrics:
        lyrics = []
        for seg in result.lyrics:
            words = [WordSegmentSchema(**w) for w in seg.get("words", [])]
            lyrics.append(
                LyricSegmentSchema(
                    text=seg["text"],
                    start_time=seg["start_time"],
                    end_time=seg["end_time"],
                    confidence=seg["confidence"],
                    language=seg["language"],
                    words=words,
                )
            )

    # 楽曲構造
    structure = None
    if result.structure:
        structure = [StructureSegmentSchema(**s) for s in result.structure]

    return AnalysisResultResponse(
        id=str(job.id),
        status=job.status,
        created_at=job.created_at.isoformat(),
        metadata=AudioMetadata(
            filename=job.filename,
            duration_seconds=result.duration_seconds,
            sample_rate=result.sample_rate,
            key=result.key,
            scale=result.scale,
            bpm=result.bpm,
        ),
        chords=chords,
        beats=result.beats,
        downbeats=result.downbeats,
        lyrics=lyrics,
        structure=structure,
        confidence=ConfidenceMetrics(**result.confidence),
    )
