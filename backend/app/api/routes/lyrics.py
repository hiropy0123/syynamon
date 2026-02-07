"""歌詞エンドポイント。

GET  /api/lyrics/{job_id} — 歌詞データを取得する。
POST /api/lyrics/{job_id} — 歌詞を手動編集する。
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_db
from app.models.db_models import AnalysisJob
from app.models.schemas import LyricsResponse, LyricsUpdateRequest, LyricSegmentSchema, WordSegmentSchema

router = APIRouter()


@router.get("/lyrics/{job_id}", response_model=LyricsResponse)
async def get_lyrics(
    job_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> LyricsResponse:
    """歌詞データを取得する。

    Args:
        job_id: ジョブ ID
        db: DB セッション

    Returns:
        歌詞データ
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

    if job.result is None or job.result.lyrics is None:
        raise HTTPException(status_code=404, detail="歌詞データが見つかりません")

    segments = []
    for seg in job.result.lyrics:
        words = [WordSegmentSchema(**w) for w in seg.get("words", [])]
        segments.append(
            LyricSegmentSchema(
                text=seg["text"],
                start_time=seg["start_time"],
                end_time=seg["end_time"],
                confidence=seg["confidence"],
                language=seg["language"],
                words=words,
            )
        )

    # 全文テキスト
    full_text = "\n".join(seg["text"] for seg in job.result.lyrics)

    # 言語（最初のセグメントから取得）
    language = job.result.lyrics[0].get("language", "unknown") if job.result.lyrics else "unknown"

    return LyricsResponse(
        job_id=str(job_id),
        segments=segments,
        language=language,
        text=full_text,
    )


@router.post("/lyrics/{job_id}", response_model=LyricsResponse)
async def update_lyrics(
    job_id: uuid.UUID,
    request: LyricsUpdateRequest,
    db: AsyncSession = Depends(get_db),
) -> LyricsResponse:
    """歌詞を手動編集する。

    Args:
        job_id: ジョブ ID
        request: 歌詞更新リクエスト
        db: DB セッション

    Returns:
        更新後の歌詞データ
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

    if job.result is None:
        raise HTTPException(status_code=404, detail="解析結果が見つかりません")

    # テキストをセグメントに変換（行ごとに1セグメント）
    lines = [line.strip() for line in request.text.split("\n") if line.strip()]
    language = request.language if request.language != "auto" else "unknown"

    new_lyrics = [
        {
            "text": line,
            "start_time": 0.0,
            "end_time": 0.0,
            "confidence": 1.0,
            "language": language,
            "words": [],
        }
        for line in lines
    ]

    job.result.lyrics = new_lyrics
    await db.commit()

    segments = [
        LyricSegmentSchema(
            text=seg["text"],
            start_time=seg["start_time"],
            end_time=seg["end_time"],
            confidence=seg["confidence"],
            language=seg["language"],
        )
        for seg in new_lyrics
    ]

    return LyricsResponse(
        job_id=str(job_id),
        segments=segments,
        language=language,
        text=request.text,
    )
