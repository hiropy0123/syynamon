"""Pydantic リクエスト/レスポンススキーマ。

API エンドポイントの入出力バリデーションとシリアライズを行う。
"""

from pydantic import BaseModel, Field


# --- コード進行 ---


class WordSegmentSchema(BaseModel):
    """単語レベルのタイムスタンプ。"""

    word: str
    start_time: float
    end_time: float
    confidence: float


class ChordSegmentSchema(BaseModel):
    """コードセグメント。"""

    chord: str
    start_time: float
    end_time: float
    confidence: float


class LyricSegmentSchema(BaseModel):
    """歌詞セグメント。"""

    text: str
    start_time: float
    end_time: float
    confidence: float
    language: str
    words: list[WordSegmentSchema] = []


class StructureSegmentSchema(BaseModel):
    """楽曲構造セグメント。"""

    label: str  # "Intro", "Verse", "Chorus", "Bridge", "Outro"
    start_time: float
    end_time: float


# --- メタデータ ---


class AudioMetadata(BaseModel):
    """音声ファイルメタデータ。"""

    filename: str
    duration_seconds: float
    sample_rate: int
    key: str
    scale: str
    bpm: float
    time_signature: str = "4/4"


class ConfidenceMetrics(BaseModel):
    """解析確信度メトリクス。"""

    overall: float
    chord_accuracy: float
    beat_accuracy: float
    key_confidence: float


# --- 進捗 ---


class ProgressInfo(BaseModel):
    """解析進捗情報。"""

    step: str
    step_number: int
    total_steps: int
    percent: int
    message: str


# --- レスポンス ---


class JobCreatedResponse(BaseModel):
    """解析ジョブ作成レスポンス。"""

    id: str
    status: str = "queued"


class JobStatusResponse(BaseModel):
    """ジョブステータスレスポンス。"""

    id: str
    status: str
    progress: ProgressInfo | None = None
    created_at: str
    updated_at: str
    error_message: str | None = None


class AnalysisResultResponse(BaseModel):
    """解析結果レスポンス。"""

    id: str
    status: str
    created_at: str
    metadata: AudioMetadata
    chords: list[ChordSegmentSchema]
    beats: list[float]
    downbeats: list[float]
    lyrics: list[LyricSegmentSchema] | None = None
    structure: list[StructureSegmentSchema] | None = None
    confidence: ConfidenceMetrics


class LyricsResponse(BaseModel):
    """歌詞レスポンス。"""

    job_id: str
    segments: list[LyricSegmentSchema]
    language: str
    text: str


class LyricsUpdateRequest(BaseModel):
    """歌詞更新リクエスト。"""

    text: str
    language: str = Field(default="auto", pattern="^(auto|ja|en)$")
