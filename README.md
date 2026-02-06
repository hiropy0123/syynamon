# Syynamon - Claude Code プロジェクトプロンプト

## プロジェクト概要

**Syynamon** は、音声ファイル（mp3/wav）からAIベースのコード認識を行い、歌詞に自動でコード譜を割り振るウェブ/モバイルアプリケーションです。Logic Pro のChord ID相当の精度を目指します。

---

## 技術スタック

### 本番構成
- **フロントエンド:** Next.js 16 (App Router)
- **モバイル:** React Native Expo
- **バックエンド:** Python FastAPI
- **タスクキュー:** Celery + Redis
- **DB:** PostgreSQL
- **ストレージ:** S3/R2（音声ファイル）
- **GPU推論:** RunPod または同等サービス
- **AI連携:** Dify / Claude API / Gemini API
- **言語:** TypeScript（フロント）、Python 3.11（バック）

### Phase 1 プロトタイプ構成
- **UI:** Streamlit
- **解析:** Python（librosa + essentia）
- **Python:** 3.12（ローカル環境）

---

## ディレクトリ構成

```
syynamon/
├── README.md
├── .cursorrules                    # Cursor IDE用ルール（Claude Code互換）
├── docker-compose.yml
├── .env.example
│
├── prototype/                      # Phase 1: Streamlit プロトタイプ
│   ├── app.py                      # Streamlit メインアプリ
│   ├── requirements.txt
│   ├── services/
│   │   ├── __init__.py
│   │   ├── audio_loader.py         # 音声読み込み・前処理
│   │   ├── chord_analyzer.py       # コード認識エンジン
│   │   ├── beat_tracker.py         # ビート検出
│   │   ├── key_detector.py         # キー検出
│   │   └── visualizer.py           # 波形・クロマグラム可視化
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── chord_templates.py      # コードテンプレート定義
│   │   └── music_theory.py         # 音楽理論ユーティリティ
│   └── tests/
│       ├── test_chord_analyzer.py
│       └── test_audio/             # テスト用音声ファイル
│
├── backend/                        # Phase 2以降: FastAPI バックエンド
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                 # FastAPI エントリポイント
│   │   ├── config.py               # 設定管理
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── routes/
│   │   │   │   ├── analyze.py      # POST /api/analyze
│   │   │   │   ├── status.py       # GET /api/status/{job_id}
│   │   │   │   ├── results.py      # GET /api/results/{job_id}
│   │   │   │   └── lyrics.py       # GET/POST /api/lyrics
│   │   │   └── websocket/
│   │   │       └── progress.py     # WebSocket 進捗通知
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── demucs_service.py   # Demucs v4 音源分離
│   │   │   ├── chord_service.py    # BTC + madmom コード認識
│   │   │   ├── beat_service.py     # ビート検出
│   │   │   ├── lyrics_service.py   # Whisper + アライメント
│   │   │   └── llm_service.py      # Claude/Gemini 補正
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── schemas.py          # Pydantic スキーマ
│   │   │   └── database.py         # SQLAlchemy モデル
│   │   ├── workers/
│   │   │   ├── __init__.py
│   │   │   └── celery_app.py       # Celery ワーカー定義
│   │   └── utils/
│   │       ├── __init__.py
│   │       └── music_theory.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── tests/
│
├── frontend/                       # Phase 3: Next.js Webフロントエンド
│   ├── package.json
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx            # ランディング/ホーム
│   │   │   ├── analyze/
│   │   │   │   └── page.tsx        # 解析ページ
│   │   │   ├── result/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx    # 結果表示ページ
│   │   │   └── api/                # Next.js API Routes (BFF)
│   │   ├── components/
│   │   │   ├── AudioUploader.tsx
│   │   │   ├── ChordChart.tsx      # コード譜表示
│   │   │   ├── LyricsSync.tsx      # 歌詞同期再生
│   │   │   ├── WaveformViewer.tsx  # 波形/ビート可視化
│   │   │   ├── ChordEditor.tsx     # コード手動修正
│   │   │   └── ProgressTracker.tsx # 解析進捗表示
│   │   ├── hooks/
│   │   │   ├── useAudioAnalysis.ts
│   │   │   ├── useWebSocket.ts
│   │   │   └── useAudioPlayer.ts
│   │   ├── lib/
│   │   │   ├── api.ts              # バックエンドAPI呼び出し
│   │   │   └── types.ts            # 型定義
│   │   └── styles/
│   └── public/
│
└── mobile/                         # Phase 4: React Native Expo
    ├── package.json
    ├── app.json
    ├── src/
    │   ├── screens/
    │   ├── components/
    │   ├── hooks/
    │   └── services/
    └── assets/
```

---

## Phase 1: Streamlit プロトタイプ（最優先）

### 目標
音声ファイルをアップロードし、コード進行を解析・表示するプロトタイプの構築。
Python 3.12環境で動作すること。

### 使用ライブラリ（確認済み）
```
streamlit==1.54.0
librosa==0.11.0
essentia==2.1b6
numpy==2.3.5
scipy==1.16.3
matplotlib
soundfile
```

### essentia 利用可能アルゴリズム（確認済み）
- `ChordsDetection` - HPCPからコード推定
- `ChordsDetectionBeats` - ビート同期コード推定
- `NNLSChroma` - NNLS Chroma特徴量（Chordinoと同じアルゴリズム）
- `Key` / `KeyExtractor` - キー検出
- `Chromagram` - クロマグラム計算
- `ChordsDescriptors` - コード記述子

### プロトタイプ実装仕様

#### 1. audio_loader.py - 音声読み込み
```python
# 機能:
# - mp3/wav ファイル読み込み（librosa.load）
# - サンプリングレート正規化（44100Hz）
# - モノラル変換
# - 長さ制限（最大10分）
# - 波形データ返却
```

#### 2. chord_analyzer.py - コード認識エンジン（2系統並列）

**系統A: essentia ChordsDetection パイプライン**
```python
# 1. MonoLoader で音声読み込み
# 2. FrameCutter → Windowing → Spectrum → SpectralPeaks
# 3. HPCP (Harmonic Pitch Class Profile) 算出
# 4. ChordsDetection で推定
# 
# essentia のChordsDetectionは以下を返す:
# - chords: コード名のリスト
# - strength: 各コードの確信度
```

**系統B: librosa クロマテンプレートマッチング**
```python
# 1. librosa.feature.chroma_cqt() でCQTクロマグラム算出
# 2. 12音 × 時間フレーム のクロマベクトル取得
# 3. コードテンプレート（Major/Minor/7th/dim/aug等）とのコサイン類似度計算
# 4. 各フレームで最も類似度の高いコードを選択
# 5. ビート区間でのコード投票（多数決）
```

**アンサンブル**
```python
# - 両系統の結果を比較
# - 一致 → 採用（確信度 高）
# - 不一致 → 確信度の高い方を採用（確信度 中〜低）
# - 結果にconfidence scoreを付与
```

#### 3. beat_tracker.py - ビート検出
```python
# essentia.standard.BeatTrackerMultiFeature または
# essentia.standard.RhythmExtractor2013 使用
# 
# 出力:
# - beat_times: ビート位置（秒）のリスト
# - bpm: テンポ（BPM）
# - beat_intervals: ビート間隔
```

#### 4. key_detector.py - キー検出
```python
# essentia.standard.KeyExtractor 使用
# 
# 出力:
# - key: キー名（例: "C", "Am"）
# - scale: スケール（"major" / "minor"）
# - strength: 確信度
```

#### 5. visualizer.py - 可視化
```python
# matplotlib ベース:
# - 波形表示（waveform plot）
# - クロマグラム表示（12音 × 時間 ヒートマップ）
# - ビート位置の縦線表示
# - コード進行タイムライン（色分けブロック表示）
# - キー情報表示
```

#### 6. chord_templates.py - コードテンプレート定義
```python
# 12音 × コードタイプ のテンプレート辞書
# 
# サポートするコードタイプ:
# - Major (M): [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0]
# - Minor (m): [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0]
# - Dominant 7th (7): [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]
# - Minor 7th (m7): [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0]
# - Major 7th (M7): [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1]
# - Diminished (dim): [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0]
# - Augmented (aug): [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
# - Suspended 4th (sus4): [1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0]
# - Suspended 2nd (sus2): [1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0]
# - N (No Chord / Silence)
# 
# 全12キー × 全コードタイプ = テンプレートマトリクス
# ルート音のシフトは np.roll で実現
```

#### 7. music_theory.py - 音楽理論ユーティリティ
```python
# - コード名正規化（Db ↔ C#）
# - キーに基づくダイアトニックコード判定
# - コード進行の妥当性スコアリング
# - 異名同音（enharmonic）変換
# - ローマ数字分析（I, IV, V, vi 等）
```

#### 8. app.py - Streamlit メインUI
```python
# レイアウト:
# ┌─────────────────────────────────────────┐
# │  🎵 Syynamon - AI Chord Analyzer        │
# ├─────────────────────────────────────────┤
# │  [音声ファイルアップロード]               │
# │  対応形式: mp3, wav                      │
# ├─────────────────────────────────────────┤
# │  📊 解析情報                             │
# │  Key: C Major | BPM: 120               │
# ├─────────────────────────────────────────┤
# │  🎼 波形 + ビート表示                    │
# │  ┌─────────────────────────────────┐    │
# │  │ ～～～～～～～～～～～～～～～～  │    │
# │  │ |    |    |    |    |    |      │    │
# │  └─────────────────────────────────┘    │
# ├─────────────────────────────────────────┤
# │  🎹 クロマグラム                         │
# │  ┌─────────────────────────────────┐    │
# │  │ C  ████░░░████░░░████           │    │
# │  │ C# ░░░░░░░░░░░░░░░░░           │    │
# │  │ D  ░░░████░░░████░░░           │    │
# │  │ ...                             │    │
# │  └─────────────────────────────────┘    │
# ├─────────────────────────────────────────┤
# │  🎸 コード進行                           │
# │  | C    | Am   | F    | G    |          │
# │  | 0:00 | 0:03 | 0:06 | 0:09 |         │
# ├─────────────────────────────────────────┤
# │  📋 コード進行テキスト出力               │
# │  [コピー] [ダウンロード]                 │
# └─────────────────────────────────────────┘
#
# 機能:
# - st.file_uploader で音声ファイル受付
# - st.audio で音声再生
# - 解析ボタンクリックで処理開始
# - st.progress で進捗表示
# - matplotlib グラフをst.pyplot で表示
# - コード進行をst.dataframe で表形式表示
# - テキスト出力をst.code でコピー可能表示
# - サイドバーにパラメータ調整
#   - ビート感度
#   - コード認識閾値
#   - コードタイプフィルタ（Major/Minorのみ or 拡張コード含む）
```

### プロトタイプ requirements.txt
```
streamlit>=1.30.0
librosa>=0.10.0
essentia>=2.1b6
numpy>=1.24.0
scipy>=1.10.0
matplotlib>=3.7.0
soundfile>=0.12.0
```

---

## Phase 2以降: 本番解析パイプライン

### 解析フロー（アンサンブル + LLM補正）

```
音声ファイル (mp3/wav)
  ↓
① Demucs v4 (音源分離)
  ├─ vocals (ボーカル)
  ├─ bass
  ├─ drums
  └─ other (伴奏)
  ↓
② コード認識 (伴奏トラック "other")
  ├─ BTC (Bi-directional Transformer) - 主モデル
  ├─ madmom (CNN+CRF) - 補助モデル
  └─ アンサンブル投票 → 候補コード
  ↓
③ ビートトラッキング
  ├─ madmom (DBN Beat Tracker)
  └─ Beat-Transformer
  ↓
④ 歌詞タイムスタンプ同期
  ├─ faster-whisper (ボーカルトラックから転写)
  └─ LRClib / 手動歌詞 + 強制アライメント
  ↓
⑤ LLM補正 (Claude API / Gemini API)
  ├─ キー推定 → 異名同音補正 (Db vs C#)
  ├─ コード進行の音楽理論的妥当性チェック
  └─ 構造セグメンテーション (Intro/Verse/Chorus)
  ↓
⑥ 歌詞 × コード × ビート マッピング出力
```

### 主要ライブラリ（本番環境: Python 3.11）

| ライブラリ | 用途 | PyPI |
|-----------|------|------|
| demucs | 音源分離（Hybrid Transformer v4） | `demucs` |
| BTC | コード認識（Transformer） | GitHub: `jayg996/BTC-ISMIR19` |
| madmom | コード認識 + ビート検出 | `madmom` |
| faster-whisper | 音声→テキスト転写 | `faster-whisper` |
| essentia | 音声解析全般 | `essentia` |
| librosa | 音声特徴量抽出 | `librosa` |
| celery | 非同期タスクキュー | `celery[redis]` |
| anthropic | Claude API | `anthropic` |
| google-generativeai | Gemini API | `google-generativeai` |

### FastAPI エンドポイント仕様

```
POST   /api/analyze          音声ファイル解析開始（非同期）
  - Request: multipart/form-data { file: audio, options?: AnalyzeOptions }
  - Response: { job_id: string, status: "queued" }

GET    /api/status/{job_id}  解析ジョブステータス
  - Response: { job_id, status, progress: 0-100, current_step, eta_seconds }

GET    /api/results/{job_id} 解析結果取得
  - Response: { chords, beats, key, bpm, lyrics?, structure?, confidence }

GET    /api/lyrics/{job_id}  歌詞取得
POST   /api/lyrics/{job_id}  歌詞手動設定/編集

WS     /ws/progress/{job_id} リアルタイム進捗通知
```

### データスキーマ

```typescript
// 解析結果
interface AnalysisResult {
  id: string;
  status: "queued" | "processing" | "completed" | "failed";
  created_at: string;
  
  // メタ情報
  metadata: {
    filename: string;
    duration_seconds: number;
    sample_rate: number;
    key: string;           // "C", "Am" 等
    scale: "major" | "minor";
    bpm: number;
    time_signature: string; // "4/4", "3/4" 等
  };
  
  // コード進行
  chords: ChordSegment[];
  
  // ビート
  beats: number[];          // ビート位置（秒）
  downbeats: number[];      // ダウンビート位置（秒）
  
  // 歌詞（オプション）
  lyrics?: LyricSegment[];
  
  // 楽曲構造（オプション）
  structure?: StructureSegment[];
  
  // 信頼度
  confidence: {
    overall: number;        // 0.0 - 1.0
    chord_accuracy: number;
    beat_accuracy: number;
    key_confidence: number;
  };
}

interface ChordSegment {
  chord: string;            // "C", "Am7", "F#dim" 等
  start_time: number;       // 秒
  end_time: number;
  confidence: number;       // 0.0 - 1.0
  beat_position: number;    // 何拍目か
  roman_numeral?: string;   // "I", "vi", "IV", "V" 等
}

interface LyricSegment {
  text: string;
  start_time: number;
  end_time: number;
  chord?: string;           // この歌詞区間のコード
}

interface StructureSegment {
  label: string;            // "Intro", "Verse", "Chorus", "Bridge" 等
  start_time: number;
  end_time: number;
}
```

---

## コーディング規約

### Python
- **フォーマッター:** ruff format
- **リンター:** ruff check
- **型ヒント:** 全関数に型アノテーション必須
- **docstring:** Google style
- **テスト:** pytest
- **非同期:** async/await（FastAPIエンドポイント）

### TypeScript（Next.js / React Native）
- **フォーマッター:** Prettier
- **リンター:** ESLint (Next.js recommended config)
- **型安全:** strict mode、any 禁止
- **コンポーネント:** 関数コンポーネント + Hooks
- **状態管理:** Zustand または Jotai
- **スタイル:** Tailwind CSS v4
- **テスト:** Vitest + Testing Library

### 共通
- **コミットメッセージ:** Conventional Commits（feat:, fix:, docs:, refactor:, test:）
- **ブランチ戦略:** main / develop / feature/* / hotfix/*
- **環境変数:** .env.local（gitignore対象）
- **ログ:** structlog（Python）、pino（Node.js）

---

## 環境変数（.env.example）

```env
# =========================
# Syynamon 環境変数
# =========================

# --- アプリケーション ---
APP_ENV=development
APP_DEBUG=true
APP_SECRET_KEY=your-secret-key-here

# --- データベース ---
DATABASE_URL=postgresql://syynamon:password@localhost:5432/syynamon
REDIS_URL=redis://localhost:6379/0

# --- ストレージ ---
S3_BUCKET=syynamon-audio
S3_REGION=ap-northeast-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=

# --- AI / LLM ---
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
DIFY_API_KEY=
DIFY_BASE_URL=

# --- 音声解析 ---
DEMUCS_MODEL=htdemucs_ft
WHISPER_MODEL=large-v3
MAX_AUDIO_DURATION=600
ANALYSIS_TIMEOUT=300

# --- フロントエンド ---
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

---

## 開発ロードマップ

### Phase 1: プロトタイプ（4-6週間）⬅ 現在
- [ ] Streamlit プロトタイプ構築
- [ ] librosa + essentia コード認識エンジン
- [ ] ビート検出 + キー検出
- [ ] 波形・クロマグラム可視化
- [ ] コード進行テキスト出力

### Phase 2: コア解析エンジン（4-6週間）
- [ ] FastAPI セットアップ
- [ ] Demucs v4 音源分離サービス
- [ ] BTC + madmom コード認識統合（Python 3.11環境）
- [ ] Celery + Redis 非同期タスク処理
- [ ] faster-whisper 歌詞書き起こし

### Phase 3: LLM補正 + Webフロント（6-8週間）
- [ ] Claude/Gemini API コード進行補正
- [ ] キー検出・異名同音修正
- [ ] 楽曲構造セグメンテーション
- [ ] Next.js 16 Webフロントエンド
- [ ] 歌詞×コード同期表示
- [ ] WaveSurfer.js 波形可視化
- [ ] コード手動修正・エクスポート

### Phase 4: モバイル + 運用（4-5週間）
- [ ] React Native Expo クロスプラットフォーム
- [ ] オフラインキャッシュ
- [ ] ユーザーフィードバック収集
- [ ] モデルファインチューニング

---

## 参考プロジェクト

- **ChordMini:** https://github.com/ptnghia-j/ChordMiniApp（最も近いコンセプトのOSS）
- **BTC:** https://github.com/jayg996/BTC-ISMIR19
- **madmom:** https://github.com/CPJKU/madmom
- **Omnizart:** https://github.com/Music-and-Culture-Technology-Lab/omnizart
- **Demucs:** https://github.com/adefossez/demucs
- **faster-whisper:** https://github.com/SYSTRAN/faster-whisper
- **essentia docs:** https://essentia.upf.edu/reference/

---

## Claude Code への指示

### 基本方針
1. **段階的に実装する。** まずPhase 1のStreamlitプロトタイプを完成させてから次のフェーズに進むこと。
2. **動作確認を都度行う。** 各モジュール実装後に単体テストを実行すること。
3. **エラーハンドリングを丁寧に。** 音声ファイルの読み込み失敗、対応外フォーマット、長すぎる音声等を想定すること。
4. **コメントは日本語で記述する。** コード内のdocstringやコメントは日本語で書くこと。
5. **Git管理する。** 意味のある単位でコミットすること。

### Phase 1 実装順序
```
1. プロジェクト初期化（ディレクトリ作成、Git init、requirements.txt）
2. chord_templates.py（コードテンプレート定義）
3. music_theory.py（音楽理論ユーティリティ）
4. audio_loader.py（音声読み込み・前処理）
5. beat_tracker.py（ビート検出）
6. key_detector.py（キー検出）
7. chord_analyzer.py（コード認識 - 2系統 + アンサンブル）
8. visualizer.py（可視化）
9. app.py（Streamlit UI統合）
10. テスト作成・動作確認
```

### 注意事項
- Python 3.12環境では `madmom` と `chord-extractor` は非互換。代わりに `essentia` と `librosa` を使用すること。
- `essentia` のインポートは `import essentia.standard as es` で行う。
- 音声ファイルの最大長は10分（600秒）に制限すること。
- Streamlitのキャッシュ機構（`@st.cache_data`, `@st.cache_resource`）を活用してパフォーマンスを確保すること。
- 可視化のカラーパレットは見やすく統一感のあるものを使用すること。