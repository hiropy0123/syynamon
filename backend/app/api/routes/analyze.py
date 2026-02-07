"""解析開始エンドポイント。

POST /api/analyze — 音声ファイルをアップロードし非同期解析を開始する。
"""

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.config import get_settings
from app.models.db_models import AnalysisJob
from app.models.schemas import JobCreatedResponse

router = APIRouter()


@router.post("/analyze", response_model=JobCreatedResponse, status_code=202)
async def start_analysis(
    file: UploadFile = File(...),
    enable_lyrics: bool = Form(False),
    lyrics_language: str = Form("auto"),
    use_vocal_separation: bool = Form(True),
    enable_llm_correction: bool = Form(True),
    confidence_threshold: float = Form(0.3),
    db: AsyncSession = Depends(get_db),
) -> JobCreatedResponse:
    """音声ファイルをアップロードし、非同期解析を開始する。

    Args:
        file: 音声ファイル（mp3/wav）
        enable_lyrics: 歌詞文字起こしを有効にするか
        lyrics_language: 歌詞の言語（"auto", "ja", "en"）
        use_vocal_separation: ボーカル分離を使用するか
        enable_llm_correction: LLM 補正を有効にするか
        confidence_threshold: 確信度閾値
        db: DB セッション

    Returns:
        ジョブ ID とステータス
    """
    settings = get_settings()

    # ファイル形式バリデーション
    if not file.filename:
        raise HTTPException(status_code=400, detail="ファイル名が指定されていません")

    suffix = Path(file.filename).suffix.lower()
    if suffix not in {".mp3", ".wav"}:
        raise HTTPException(
            status_code=400,
            detail=f"非対応フォーマット: {suffix}（対応: .mp3, .wav）",
        )

    # ファイルサイズチェック
    content = await file.read()
    file_size = len(content)
    max_size = settings.max_upload_size_mb * 1024 * 1024

    if file_size > max_size:
        raise HTTPException(
            status_code=413,
            detail=f"ファイルサイズが上限を超えています（{settings.max_upload_size_mb}MB）",
        )

    # アップロードディレクトリ確保
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)

    # ファイル保存
    job_id = uuid.uuid4()
    file_ext = suffix
    saved_path = upload_dir / f"{job_id}{file_ext}"
    saved_path.write_bytes(content)

    # DB にジョブ登録
    job = AnalysisJob(
        id=job_id,
        status="queued",
        filename=file.filename,
        file_path=str(saved_path),
        file_size=file_size,
    )
    db.add(job)
    await db.commit()

    # Celery タスクをディスパッチ
    from app.workers.tasks import analyze_pipeline

    options = {
        "enable_lyrics": enable_lyrics,
        "lyrics_language": lyrics_language,
        "use_vocal_separation": use_vocal_separation,
        "enable_llm_correction": enable_llm_correction,
        "confidence_threshold": confidence_threshold,
    }
    analyze_pipeline.delay(str(job_id), str(saved_path), options)

    return JobCreatedResponse(id=str(job_id), status="queued")
