# CLAUDE.md - Syynamon Project Instructions

## Project
**Syynamon** - AI-powered chord recognition app that analyzes audio files (mp3/wav) and maps chord progressions to lyrics. Targeting Logic Pro Chord ID-level accuracy.

## Current Phase
**Phase 1: Streamlit Prototype** - Build a working chord analysis prototype using librosa + essentia on Python 3.12.

## Tech Stack (Phase 1)
- Python 3.12, Streamlit, librosa 0.11, essentia 2.1b6, numpy, scipy, matplotlib, soundfile
- torch + torchaudio（Demucs ボーカル分離）, faster-whisper（歌詞文字起こし）
- ⚠️ madmom / chord-extractor は Python 3.12 非互換 → essentia + librosa で代替

## Project Structure
```
syynamon/
├── CLAUDE.md
├── prototype/
│   ├── app.py                      # Streamlit メインUI（コード進行 + 歌詞タブ）
│   ├── requirements.txt
│   ├── services/
│   │   ├── audio_loader.py         # 音声読み込み（librosa, 44100Hz, mono, max 10min）
│   │   ├── chord_analyzer.py       # コード認識（essentia HPCP + librosa chroma_cqt アンサンブル）
│   │   ├── beat_tracker.py         # ビート検出（essentia RhythmExtractor2013）
│   │   ├── key_detector.py         # キー検出（essentia KeyExtractor）
│   │   ├── vocal_separator.py      # ボーカル分離（torchaudio Demucs htdemucs）
│   │   ├── lyrics_transcriber.py   # 歌詞文字起こし（faster-whisper large-v3-turbo）
│   │   └── visualizer.py           # matplotlib 可視化
│   ├── utils/
│   │   ├── chord_templates.py      # 12音 × コードタイプ テンプレート
│   │   └── music_theory.py         # 異名同音変換、ダイアトニック判定
│   └── tests/
```

## Implementation Order
1. `utils/chord_templates.py` - コードテンプレート定義（Maj/Min/7th/dim/aug/sus）
2. `utils/music_theory.py` - 音楽理論ユーティリティ
3. `services/audio_loader.py` - 音声前処理
4. `services/beat_tracker.py` - ビート検出
5. `services/key_detector.py` - キー検出
6. `services/chord_analyzer.py` - 2系統コード認識 + アンサンブル
7. `services/visualizer.py` - 波形/クロマグラム/コード進行可視化
8. `services/vocal_separator.py` - Demucs ボーカル分離
9. `services/lyrics_transcriber.py` - faster-whisper 歌詞文字起こし
10. `app.py` - Streamlit統合UI（コード進行 + 歌詞タブ）
11. テスト

## Chord Analysis Architecture
Two parallel pipelines with ensemble voting:

**Pipeline A (essentia):**
MonoLoader → FrameCutter → Windowing → Spectrum → SpectralPeaks → HPCP → ChordsDetection

**Pipeline B (librosa):**
librosa.feature.chroma_cqt() → cosine similarity vs chord templates → per-beat voting

**Ensemble:** Both agree → high confidence. Disagree → use higher confidence result.

## Lyrics Transcription Architecture
Two-stage pipeline: Demucs vocal separation + faster-whisper STT

**Stage 1 (torchaudio Demucs):**
Audio → HDEMUCS_HIGH_MUSDB_PLUS → 4stems (drums/bass/other/vocals) → vocals mono

**Stage 2 (faster-whisper):**
Vocals (16kHz resample) → WhisperModel(large-v3-turbo, INT8) → word_timestamps → LyricSegment[]

**Sync:** ChordSegment[] と LyricSegment[] を時間軸で重ね合わせて同期表示

## Coding Rules
- 言語: Python / コメント・docstring は日本語
- Type hints on all functions
- Google-style docstrings
- ruff format + ruff check
- pytest for tests
- Use `@st.cache_data` / `@st.cache_resource` for Streamlit performance
- Conventional Commits (feat:, fix:, docs:, refactor:, test:)
- essentia import: `import essentia.standard as es`

## Key Data Types
```python
@dataclass
class ChordSegment:
    chord: str           # "C", "Am7", "F#dim"
    start_time: float    # seconds
    end_time: float
    confidence: float    # 0.0-1.0

@dataclass
class AnalysisResult:
    key: str             # "C", "Am"
    scale: str           # "major" / "minor"
    bpm: float
    beats: list[float]   # beat positions in seconds
    chords: list[ChordSegment]

@dataclass
class WordSegment:
    word: str            # "こんにちは"
    start_time: float
    end_time: float
    confidence: float    # 0.0-1.0

@dataclass
class LyricSegment:
    text: str            # "夜に駆ける"
    start_time: float
    end_time: float
    confidence: float
    language: str        # "ja" / "en"
    words: list[WordSegment]

@dataclass
class TranscriptionResult:
    segments: list[LyricSegment]
    language: str
    language_probability: float
    duration: float
    text: str            # 全文テキスト
```

## Future Phases (reference only)
- Phase 2: FastAPI + BTC + madmom + Celery (Python 3.11) ※ Demucs は Phase 1 で先行導入済み
- Phase 3: Next.js 16 frontend + LLM correction (Claude/Gemini)
- Phase 4: React Native Expo mobile app

## Reference
- Full architecture doc: `syynamon-claude-code-prompt.md`
- ChordMini (similar OSS): https://github.com/ptnghia-j/ChordMiniApp
- essentia docs: https://essentia.upf.edu/reference/