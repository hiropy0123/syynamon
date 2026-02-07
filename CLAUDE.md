# CLAUDE.md - Syynamon Project Instructions

## Project
**Syynamon** - AI-powered chord recognition app that analyzes audio files (mp3/wav) and maps chord progressions to lyrics. Targeting Logic Pro Chord ID-level accuracy.

## Current Phase
**Phase 2: FastAPI Backend** - 本番対応の REST API バックエンド。3系統コード認識アンサンブル（essentia + librosa + BTC）、Claude API による LLM 補正、PostgreSQL + Redis/Celery 非同期処理。

## Tech Stack
### Phase 1 (Streamlit Prototype) ✅ 完了
- Python 3.12, Streamlit, librosa 0.11, essentia 2.1b6, numpy, scipy, matplotlib, soundfile
- torch + torchaudio（Demucs ボーカル分離）, faster-whisper（歌詞文字起こし）

### Phase 2 (FastAPI Backend) 🔧 開発中
- Python 3.12, FastAPI, Uvicorn, pydantic-settings
- PostgreSQL 16 + SQLAlchemy 2.0 (async) + Alembic
- Redis 7 + Celery 5
- BTC (Bi-directional Transformer) — 第3コード認識パイプライン
- Anthropic SDK（Claude API）— LLM コード進行補正
- Docker Compose（API + Worker + PostgreSQL + Redis）

## Project Structure
```
syynamon/
├── CLAUDE.md
├── prototype/                          # Phase 1: Streamlit プロトタイプ
│   ├── app.py                          # Streamlit メインUI
│   ├── requirements.txt
│   ├── services/
│   │   ├── audio_loader.py             # 音声読み込み
│   │   ├── chord_analyzer.py           # 2系統コード認識 + テンション検出
│   │   ├── beat_tracker.py             # ビート検出（essentia）
│   │   ├── key_detector.py             # キー検出（essentia）
│   │   ├── vocal_separator.py          # ボーカル分離（Demucs）
│   │   ├── lyrics_transcriber.py       # 歌詞文字起こし（faster-whisper）
│   │   └── visualizer.py              # matplotlib 可視化
│   ├── utils/
│   │   ├── chord_templates.py          # コードテンプレート
│   │   └── music_theory.py             # 音楽理論ユーティリティ
│   └── tests/
├── backend/                            # Phase 2: FastAPI バックエンド
│   ├── app/
│   │   ├── main.py                     # FastAPI エントリポイント
│   │   ├── config.py                   # pydantic-settings 設定
│   │   ├── api/
│   │   │   ├── deps.py                 # DI（DB session, Redis）
│   │   │   ├── routes/
│   │   │   │   ├── analyze.py          # POST /api/analyze
│   │   │   │   ├── status.py           # GET /api/status/{job_id}
│   │   │   │   ├── results.py          # GET /api/results/{job_id}
│   │   │   │   └── lyrics.py           # GET/POST /api/lyrics/{job_id}
│   │   │   └── websocket/
│   │   │       └── progress.py         # WS /ws/progress/{job_id}
│   │   ├── services/
│   │   │   ├── audio_service.py        # 音声読み込み
│   │   │   ├── beat_service.py         # ビート検出
│   │   │   ├── key_service.py          # キー検出
│   │   │   ├── chord_service.py        # 3系統コード認識アンサンブル
│   │   │   ├── btc_service.py          # BTC Transformer パイプライン
│   │   │   ├── demucs_service.py       # ボーカル分離
│   │   │   ├── lyrics_service.py       # 歌詞文字起こし
│   │   │   └── llm_service.py          # Claude API 補正
│   │   ├── models/
│   │   │   ├── database.py             # SQLAlchemy engine + session
│   │   │   ├── db_models.py            # ORM: AnalysisJob, AnalysisResult
│   │   │   └── schemas.py              # Pydantic request/response
│   │   ├── workers/
│   │   │   ├── celery_app.py           # Celery 設定
│   │   │   ├── progress.py             # Redis 進捗トラッキング
│   │   │   └── tasks.py                # 解析パイプラインタスク
│   │   └── utils/
│   │       ├── chord_templates.py      # ← prototype から移植
│   │       └── music_theory.py         # ← prototype から移植
│   ├── alembic/                        # DB マイグレーション
│   ├── ml_models/                      # BTC モデル weights
│   ├── tests/
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── pyproject.toml
```

## API Endpoints (Phase 2)
```
POST   /api/analyze          音声アップロード → 非同期解析開始（202）
GET    /api/status/{job_id}  ジョブステータス + Redis 進捗
GET    /api/results/{job_id} 解析結果（completed 時のみ）
GET    /api/lyrics/{job_id}  歌詞取得
POST   /api/lyrics/{job_id}  歌詞手動編集
WS     /ws/progress/{job_id} リアルタイム進捗配信
GET    /health               ヘルスチェック
```

## Chord Analysis Architecture (Phase 2)
Three parallel pipelines with 3-way ensemble voting:

**Pipeline A (essentia):**
FrameCutter → Windowing → Spectrum → SpectralPeaks → HPCP → ChordsDetection

**Pipeline B (librosa):**
librosa.feature.chroma_cqt() → cosine similarity vs chord templates → per-beat voting

**Pipeline C (BTC):**
CQT spectrogram → Bi-directional Transformer → frame-level labels → per-beat voting

**Ensemble:** 3/3一致→最高確信度, 2/3一致→多数決, 全不一致→最高確信度（ペナルティ）
BTC 利用不可時は 2系統にフォールバック。

**Stage 2 (Tension Detection):** 残差クロマベクトル解析 + 音楽理論フィルタ

**LLM Correction:** Claude API で低確信度コードの修正 + 楽曲構造推定（Intro/Verse/Chorus/Bridge/Outro）

## Celery Pipeline
単一タスク設計（numpy 配列のシリアライズ回避）:
1. load_audio → 2. beat_detect → 3. key_detect → 4. chord_recognize
→ 5. demucs_separate → 6. lyrics_transcribe → 7. llm_correction → 8. store_results

進捗は Redis で個別管理、WebSocket で配信。

## Coding Rules
- 言語: Python / コメント・docstring は日本語
- Type hints on all functions
- Google-style docstrings
- ruff format + ruff check
- pytest for tests
- Conventional Commits (feat:, fix:, docs:, refactor:, test:)
- essentia import: `import essentia.standard as es`
- Backend imports: `from app.services.xxx import ...`, `from app.utils.xxx import ...`
- Config: `pydantic-settings` + `.env` ファイル、プレフィックス `SYYNAMON_`

## Key Data Types
```python
# --- Phase 1 (prototype) ---
@dataclass
class ChordSegment:
    chord: str           # "C", "Am7", "F#dim"
    start_time: float
    end_time: float
    confidence: float    # 0.0-1.0

@dataclass
class AnalysisResult:
    key: str             # "C", "Am"
    scale: str           # "major" / "minor"
    bpm: float
    beats: list[float]
    chords: list[ChordSegment]

@dataclass
class LyricSegment:
    text: str
    start_time: float
    end_time: float
    confidence: float
    language: str        # "ja" / "en"
    words: list[WordSegment]

# --- Phase 2 (backend) ---
@dataclass
class StructureSegment:
    label: str           # "Intro", "Verse", "Chorus", "Bridge", "Outro"
    start_time: float
    end_time: float

@dataclass
class LLMCorrectionResult:
    corrected_chords: list[dict]
    structure: list[StructureSegment]
    corrections_count: int
    corrections_detail: list[CorrectionDetail]
```

## Database Schema (Phase 2)
```
analysis_jobs: id(UUID), status, filename, file_path, file_size, error_message, created_at, updated_at
analysis_results: id(UUID), job_id(FK), duration_seconds, sample_rate, key, scale, bpm,
                  beats(JSON), downbeats(JSON), chords(JSON), lyrics(JSON), structure(JSON),
                  confidence(JSON), llm_corrections_applied, llm_corrections_count, created_at
```

## Docker Setup (Phase 2)
```bash
cd backend
cp .env.example .env  # API キー等を設定
docker compose up     # API + Worker + PostgreSQL + Redis 起動
# 別ターミナルで:
docker compose exec api alembic upgrade head  # マイグレーション
```

## Future Phases (reference only)
- Phase 3: Next.js 16 frontend + LLM correction UI
- Phase 4: React Native Expo mobile app

## Reference
- Full architecture doc: `syynamon-claude-code-prompt.md`
- ChordMini (similar OSS): https://github.com/ptnghia-j/ChordMiniApp
- BTC: https://github.com/jayg996/BTC-ISMIR19
- essentia docs: https://essentia.upf.edu/reference/
