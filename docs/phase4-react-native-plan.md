# Phase 4: React Native Expo モバイルアプリ 実装計画

> **ステータス:** 計画段階（Phase 2 完了後に着手）
> **想定期間:** 6〜8 週間
> **前提条件:** Phase 2（FastAPI バックエンド）+ Phase 3（Next.js フロントエンド）完了済み

---

## 目次

1. [概要とゴール](#1-概要とゴール)
2. [技術スタック](#2-技術スタック)
3. [アーキテクチャ設計](#3-アーキテクチャ設計)
4. [プロジェクト構成](#4-プロジェクト構成)
5. [画面設計](#5-画面設計)
6. [実装ステップ](#6-実装ステップ)
7. [API 連携設計](#7-api-連携設計)
8. [オフライン対応](#8-オフライン対応)
9. [音声処理戦略](#9-音声処理戦略)
10. [可視化実装](#10-可視化実装)
11. [パフォーマンス最適化](#11-パフォーマンス最適化)
12. [テスト戦略](#12-テスト戦略)
13. [デプロイ・リリース](#13-デプロイリリース)
14. [依存関係・リスク](#14-依存関係リスク)

---

## 1. 概要とゴール

### 目的
Syynamon のコード認識・歌詞文字起こし機能を iOS / Android ネイティブアプリとして提供する。

### Phase 4 のスコープ
- **音声ファイル選択・再生** — デバイス上の mp3/wav を選択し再生
- **コード解析リクエスト** — Phase 2 の FastAPI バックエンドに音声をアップロードし解析結果を取得
- **コード進行表示** — タイムライン上にコードをリアルタイム同期表示
- **歌詞同期表示** — コード進行と歌詞をタイムスタンプ同期で並列表示
- **オフライン閲覧** — 過去の解析結果をローカル DB にキャッシュしオフラインで閲覧可能
- **波形・クロマグラム可視化** — react-native-skia による GPU 描画

### Phase 4 のスコープ外（将来検討）
- デバイス上でのオンデバイス推論（BTC モデル等）
- リアルタイム録音→即時解析
- ソーシャル共有・コラボ機能
- LLM によるコード修正提案（Phase 3 Web 側で先行実装）

---

## 2. 技術スタック

### コアフレームワーク

| カテゴリ | 技術 | バージョン | 理由 |
|---------|------|-----------|------|
| フレームワーク | **Expo SDK 55+** | ≥55.0.0 | New Architecture 必須化、Hermes v1、最新 API |
| React Native | **RN 0.83+** | ≥0.83.1 | Fabric + TurboModules + JSI 完全移行 |
| React | **React 19.2+** | ≥19.2.0 | Concurrent rendering、Suspense 改善 |
| JS エンジン | **Hermes v1** | 最新 | 起動時間短縮、バイトコード差分 OTA |
| 言語 | **TypeScript 5.x** | ≥5.6 | 厳密型チェック |

### ライブラリ選定

| カテゴリ | ライブラリ | 用途 |
|---------|-----------|------|
| **ナビゲーション** | Expo Router v4+ | ファイルベースルーティング、ガード、プリフェッチ |
| **音声再生** | react-native-track-player | バックグラウンド再生、ロック画面コントロール |
| **音声処理** | react-native-audio-api | Web Audio API 準拠、AnalyserNode で FFT データ取得 |
| **音声波形データ** | expo-audio | useAudioSampleListener で PCM データ取得 |
| **ファイル選択** | expo-document-picker | mp3/wav ファイル選択 |
| **可視化** | react-native-skia (Shopify) | GPU 加速 Canvas で波形・クロマグラム描画 |
| **スタイリング** | NativeWind v4 | Tailwind CSS ユーティリティ（Web 知識の流用） |
| **クライアント状態** | Zustand v5 | シンプルで軽量なグローバル状態管理 |
| **サーバー状態** | TanStack Query v5 | API キャッシュ、自動リフェッチ、楽観的更新 |
| **HTTP** | Axios | インターセプター、リクエスト変換 |
| **ローカル DB** | expo-sqlite | 解析結果キャッシュ、オフライン対応 |
| **KV ストレージ** | react-native-mmkv | 設定値・トークン保存（AsyncStorage の 30 倍高速） |
| **ファイルシステム** | expo-file-system | 音声ファイルキャッシュ |
| **アニメーション** | react-native-reanimated v3 | UI アニメーション（再生バー、トランジション） |
| **アイコン** | @expo/vector-icons | アイコンセット |
| **フォーム** | react-hook-form + zod | バリデーション（設定画面等） |

---

## 3. アーキテクチャ設計

### 全体構成図

```
┌─────────────────────────────────────────────────────────┐
│                  React Native (Expo)                     │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │  Screens  │  │Components│  │  Hooks   │              │
│  └─────┬────┘  └─────┬────┘  └─────┬────┘              │
│        │              │              │                   │
│  ┌─────▼──────────────▼──────────────▼────┐             │
│  │           State Management              │             │
│  │  ┌─────────┐  ┌──────────────────┐     │             │
│  │  │ Zustand  │  │ TanStack Query   │     │             │
│  │  │ (client) │  │ (server state)   │     │             │
│  │  └─────────┘  └────────┬─────────┘     │             │
│  └─────────────────────────┼──────────────┘             │
│                            │                             │
│  ┌─────────────────────────▼──────────────┐             │
│  │          Data Layer                     │             │
│  │  ┌──────────┐  ┌─────────┐  ┌───────┐ │             │
│  │  │expo-sqlite│  │  MMKV   │  │ Files │ │             │
│  │  │(解析結果) │  │(設定値) │  │(音声) │ │             │
│  │  └──────────┘  └─────────┘  └───────┘ │             │
│  └────────────────────────────────────────┘             │
│                                                          │
│  ┌────────────────────────────────────────┐             │
│  │        Audio Engine                     │             │
│  │  ┌──────────────────┐ ┌──────────────┐ │             │
│  │  │react-native-     │ │react-native- │ │             │
│  │  │track-player      │ │audio-api     │ │             │
│  │  │(再生制御)        │ │(FFT/波形)    │ │             │
│  │  └──────────────────┘ └──────────────┘ │             │
│  └────────────────────────────────────────┘             │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTPS (REST API)
                       ▼
┌──────────────────────────────────────────────────────────┐
│              Phase 2: FastAPI Backend                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐          │
│  │ 音声受付  │  │ Celery   │  │ 解析結果 DB  │          │
│  │ エンド    │  │ ワーカー │  │ (PostgreSQL) │          │
│  │ ポイント  │  │ (BTC等)  │  │              │          │
│  └──────────┘  └──────────┘  └──────────────┘          │
└──────────────────────────────────────────────────────────┘
```

### レイヤー設計

```
src/
├── app/           # Expo Router ルート定義（画面）
├── components/    # 再利用可能 UI コンポーネント
├── features/      # 機能単位モジュール（コード解析、歌詞等）
├── hooks/         # カスタム React Hooks
├── services/      # API クライアント、音声エンジン
├── stores/        # Zustand ストア
├── db/            # SQLite スキーマ・クエリ
├── utils/         # 汎用ユーティリティ
├── constants/     # 定数定義
└── types/         # TypeScript 型定義
```

---

## 4. プロジェクト構成

```
syynamon-mobile/
├── app.json                          # Expo 設定
├── eas.json                          # EAS Build / Submit 設定
├── tsconfig.json
├── package.json
├── babel.config.js
├── tailwind.config.ts                # NativeWind 設定
├── nativewind-env.d.ts
│
├── src/
│   ├── app/                          # Expo Router (ファイルベースルーティング)
│   │   ├── _layout.tsx               # Root レイアウト（Provider ラッパー）
│   │   ├── (auth)/                   # 認証グループ（将来用）
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   ├── (tabs)/                   # メインタブナビゲーション
│   │   │   ├── _layout.tsx           # Tab Navigator 定義
│   │   │   ├── index.tsx             # ホーム（解析開始）
│   │   │   ├── library.tsx           # ライブラリ（解析履歴一覧）
│   │   │   └── settings.tsx          # 設定
│   │   ├── analysis/
│   │   │   └── [id].tsx              # 解析結果詳細画面
│   │   └── +not-found.tsx
│   │
│   ├── components/
│   │   ├── ui/                       # 汎用 UI 部品
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   └── Badge.tsx
│   │   ├── audio/                    # 音声関連コンポーネント
│   │   │   ├── AudioPlayer.tsx       # 再生コントロール
│   │   │   ├── WaveformView.tsx      # 波形表示（Skia）
│   │   │   ├── PlaybackSlider.tsx    # シークバー
│   │   │   └── FilePickerButton.tsx  # ファイル選択ボタン
│   │   ├── chord/                    # コード表示コンポーネント
│   │   │   ├── ChordTimeline.tsx     # コードタイムライン（Skia）
│   │   │   ├── ChordBadge.tsx        # 個別コードバッジ
│   │   │   ├── ChordProgressionList.tsx # コード進行リスト
│   │   │   └── ChromagramView.tsx    # クロマグラム（Skia）
│   │   ├── lyrics/                   # 歌詞表示コンポーネント
│   │   │   ├── LyricsView.tsx        # 歌詞タイムスタンプ表示
│   │   │   ├── LyricLine.tsx         # 歌詞 1 行
│   │   │   └── SyncedView.tsx        # コード+歌詞同期表示
│   │   └── analysis/                 # 解析関連コンポーネント
│   │       ├── AnalysisCard.tsx      # 解析結果サマリーカード
│   │       ├── KeyBpmDisplay.tsx     # キー・BPM 表示
│   │       └── UploadProgress.tsx    # アップロード進捗
│   │
│   ├── features/                     # 機能モジュール
│   │   ├── analysis/
│   │   │   ├── useAnalysis.ts        # 解析リクエスト hook
│   │   │   ├── useAnalysisHistory.ts # 解析履歴 hook
│   │   │   └── analysisApi.ts        # API 関数
│   │   ├── audio/
│   │   │   ├── useAudioPlayer.ts     # 再生制御 hook
│   │   │   ├── useWaveformData.ts    # 波形データ hook
│   │   │   └── audioService.ts       # 音声エンジン初期化
│   │   └── lyrics/
│   │       ├── useLyrics.ts          # 歌詞データ hook
│   │       └── useSyncedPlayback.ts  # コード+歌詞+再生同期 hook
│   │
│   ├── services/
│   │   ├── api/
│   │   │   ├── client.ts             # Axios インスタンス + インターセプター
│   │   │   ├── endpoints.ts          # API エンドポイント定義
│   │   │   └── types.ts              # API レスポンス型
│   │   └── audio/
│   │       ├── trackPlayer.ts        # react-native-track-player 設定
│   │       └── audioAnalyzer.ts      # react-native-audio-api ラッパー
│   │
│   ├── stores/
│   │   ├── usePlayerStore.ts         # 再生状態（現在位置、再生中フラグ等）
│   │   ├── useAnalysisStore.ts       # 解析状態（進捗、結果キャッシュ）
│   │   └── useSettingsStore.ts       # ユーザー設定（コードフィルター、表示設定）
│   │
│   ├── db/
│   │   ├── schema.ts                 # SQLite テーブル定義
│   │   ├── migrations.ts             # マイグレーション
│   │   ├── queries.ts                # CRUD クエリ
│   │   └── useDatabase.ts            # DB 初期化 hook
│   │
│   ├── utils/
│   │   ├── formatTime.ts             # 秒 → mm:ss 変換
│   │   ├── chordUtils.ts             # コード表記ユーティリティ
│   │   └── fileUtils.ts              # ファイルパス・MIME 判定
│   │
│   ├── constants/
│   │   ├── colors.ts                 # カラーパレット
│   │   ├── layout.ts                 # レイアウト定数
│   │   └── music.ts                  # 音楽定数（音名、コードタイプ等）
│   │
│   └── types/
│       ├── chord.ts                  # ChordSegment, AnalysisResult
│       ├── lyrics.ts                 # LyricSegment, TranscriptionResult
│       ├── audio.ts                  # AudioFile, PlaybackState
│       └── navigation.ts            # ルートパラメータ型
│
├── assets/
│   ├── fonts/
│   ├── images/
│   └── icons/
│
└── __tests__/
    ├── components/
    ├── features/
    ├── services/
    └── utils/
```

---

## 5. 画面設計

### 5.1 タブ構成

| タブ | アイコン | 画面 | 機能 |
|------|---------|------|------|
| ホーム | 🎵 | `(tabs)/index.tsx` | ファイル選択→解析開始 |
| ライブラリ | 📚 | `(tabs)/library.tsx` | 解析履歴一覧・検索 |
| 設定 | ⚙️ | `(tabs)/settings.tsx` | アプリ設定 |

### 5.2 ホーム画面（解析開始）

```
┌──────────────────────────────┐
│  Syynamon                    │
├──────────────────────────────┤
│                              │
│   ┌──────────────────────┐   │
│   │                      │   │
│   │   🎵 音声ファイルを   │   │
│   │      選択してください  │   │
│   │                      │   │
│   │  [ファイルを選択]     │   │
│   │                      │   │
│   └──────────────────────┘   │
│                              │
│  ── 最近の解析 ──            │
│  ┌────────────────────────┐  │
│  │ 🎸 夜に駆ける.mp3      │  │
│  │ Key: Eb minor | 130BPM │  │
│  │ 2分前                  │  │
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ 🎸 Lemon.wav           │  │
│  │ Key: G# major | 87BPM  │  │
│  │ 1時間前                │  │
│  └────────────────────────┘  │
│                              │
├──[🏠]────[📚]────[⚙️]──────┤
└──────────────────────────────┘
```

### 5.3 解析結果詳細画面（`analysis/[id].tsx`）

3 つのセクションをスクロールまたはタブ切替で表示：

**セクション A: プレーヤー + メタ情報**
```
┌──────────────────────────────┐
│ ← 夜に駆ける.mp3            │
├──────────────────────────────┤
│ Key: Eb minor | BPM: 130    │
│ Duration: 4:12               │
│                              │
│ ▶ ━━━━━━━●━━━━━ 2:31 / 4:12 │
│                              │
│ [波形ビジュアライゼーション]  │
│ ▁▂▃▅▇▅▃▂▁▂▃▅▇█▇▅▃▂▁▂▃▅▃▂  │
└──────────────────────────────┘
```

**セクション B: コード進行**
```
┌──────────────────────────────┐
│ 🎸 コード進行                │
├──────────────────────────────┤
│ [コードタイムライン表示]      │
│ |Am |F  |C  |G  |Am |F  |  │
│  vi  IV  I   V   vi  IV     │
│                              │
│ ┌──────┬───────┬──────────┐ │
│ │ Time │ Chord │ Conf.    │ │
│ ├──────┼───────┼──────────┤ │
│ │ 0:00 │ Am    │ ████░ 85%│ │
│ │ 0:02 │ F     │ ███░░ 72%│ │
│ │ 0:04 │ C     │ █████ 95%│ │
│ │ 0:06 │ G     │ ████░ 81%│ │
│ └──────┴───────┴──────────┘ │
└──────────────────────────────┘
```

**セクション C: 歌詞同期**
```
┌──────────────────────────────┐
│ 🎤 歌詞                     │
├──────────────────────────────┤
│                              │
│ 0:15 Am     F                │
│      沈むように               │
│                              │
│ 0:18 C      G         ← 現在 │
│ >>>  溶けていくように <<<     │
│                              │
│ 0:21 Am     F                │
│      二人だけの空が           │
│                              │
└──────────────────────────────┘
```

### 5.4 ライブラリ画面

```
┌──────────────────────────────┐
│  ライブラリ          🔍      │
├──────────────────────────────┤
│ [全て] [お気に入り]          │
│                              │
│ ┌────────────────────────┐   │
│ │ 🎸 夜に駆ける.mp3      │   │
│ │ Eb minor | 130 BPM     │   │
│ │ 28 chords | ★          │   │
│ │ 2025-01-15              │   │
│ └────────────────────────┘   │
│ ┌────────────────────────┐   │
│ │ 🎸 Lemon.wav           │   │
│ │ G# major | 87 BPM      │   │
│ │ 45 chords              │   │
│ │ 2025-01-14              │   │
│ └────────────────────────┘   │
│          ...                 │
├──[🏠]────[📚]────[⚙️]──────┤
└──────────────────────────────┘
```

### 5.5 設定画面

```
┌──────────────────────────────┐
│  設定                        │
├──────────────────────────────┤
│                              │
│ 解析設定                     │
│ ┌────────────────────────┐   │
│ │ コードタイプフィルター   │   │
│ │  ☑ Major/Minor          │   │
│ │  ☑ 7th                  │   │
│ │  ☐ dim/aug              │   │
│ │  ☐ sus                  │   │
│ ├────────────────────────┤   │
│ │ 信頼度しきい値          │   │
│ │  ━━━━━━●━━━━ 0.3       │   │
│ ├────────────────────────┤   │
│ │ 歌詞文字起こし          │   │
│ │  [ON] ●━━━             │   │
│ ├────────────────────────┤   │
│ │ 言語                    │   │
│ │  [自動検出 ▼]           │   │
│ └────────────────────────┘   │
│                              │
│ 表示設定                     │
│ ┌────────────────────────┐   │
│ │ テーマ     [ダーク ▼]   │   │
│ │ 波形表示   [ON]         │   │
│ └────────────────────────┘   │
│                              │
│ データ管理                   │
│ ┌────────────────────────┐   │
│ │ キャッシュクリア         │   │
│ │ エクスポート（JSON）     │   │
│ └────────────────────────┘   │
│                              │
├──[🏠]────[📚]────[⚙️]──────┤
└──────────────────────────────┘
```

---

## 6. 実装ステップ

### Week 1: プロジェクト初期化・基盤構築

| # | タスク | 成果物 |
|---|-------|--------|
| 1.1 | Expo プロジェクト作成 (`npx create-expo-app syynamon-mobile --template tabs`) | プロジェクト骨格 |
| 1.2 | TypeScript 厳密設定 (`strict: true`, パスエイリアス `@/`) | tsconfig.json |
| 1.3 | NativeWind v4 セットアップ | tailwind.config.ts, babel 設定 |
| 1.4 | Expo Router ファイル構成作成（`src/app/` 配下） | ルーティング構造 |
| 1.5 | EAS プロジェクト初期化 (`eas init`, `eas.json` 設定) | eas.json |
| 1.6 | ESLint + Prettier 設定 | .eslintrc.js, .prettierrc |
| 1.7 | 基本 UI コンポーネント作成（Button, Card, Badge 等） | `components/ui/` |
| 1.8 | カラーパレット・レイアウト定数定義 | `constants/` |
| 1.9 | 型定義ファイル作成（ChordSegment, AnalysisResult 等） | `types/` |

**Week 1 検証:**
- `npx expo start` で開発サーバー起動確認
- iOS Simulator / Android Emulator でタブナビゲーション動作確認
- EAS Build (development プロファイル) で実機ビルド確認

---

### Week 2: 状態管理・API クライアント・ローカル DB

| # | タスク | 成果物 |
|---|-------|--------|
| 2.1 | Zustand ストア作成（player, analysis, settings） | `stores/` |
| 2.2 | MMKV セットアップ（設定値永続化） | useSettingsStore 永続化 |
| 2.3 | Axios クライアント作成（ベース URL, インターセプター） | `services/api/client.ts` |
| 2.4 | API エンドポイント関数定義 | `services/api/endpoints.ts` |
| 2.5 | TanStack Query Provider セットアップ | `app/_layout.tsx` |
| 2.6 | expo-sqlite スキーマ定義・マイグレーション | `db/schema.ts`, `db/migrations.ts` |
| 2.7 | DB CRUD クエリ関数 | `db/queries.ts` |
| 2.8 | useDatabase 初期化 hook | `db/useDatabase.ts` |

**Week 2 検証:**
- Zustand ストアの状態更新・リアクティブ反映テスト
- API クライアントのモックレスポンステスト
- SQLite の CRUD 操作確認

---

### Week 3: 音声ファイル選択・再生エンジン

| # | タスク | 成果物 |
|---|-------|--------|
| 3.1 | expo-document-picker 統合（mp3/wav フィルター） | FilePickerButton.tsx |
| 3.2 | react-native-track-player 初期化・設定 | `services/audio/trackPlayer.ts` |
| 3.3 | AudioPlayer コンポーネント（再生/一時停止/シーク） | AudioPlayer.tsx |
| 3.4 | PlaybackSlider コンポーネント（Reanimated） | PlaybackSlider.tsx |
| 3.5 | useAudioPlayer hook（再生状態管理） | `features/audio/useAudioPlayer.ts` |
| 3.6 | バックグラウンド再生対応（app.json 設定） | app.json の UIBackgroundModes |
| 3.7 | ロック画面コントロール対応 | TrackPlayer メタデータ設定 |
| 3.8 | expo-file-system による音声ファイルキャッシュ | `utils/fileUtils.ts` |

**Week 3 検証:**
- 実機でファイル選択→再生→一時停止→シーク動作確認
- バックグラウンド再生・ロック画面コントロール確認
- 長時間音声（10 分）の再生安定性テスト

---

### Week 4: コード解析リクエスト・結果表示

| # | タスク | 成果物 |
|---|-------|--------|
| 4.1 | 音声アップロード API 統合（multipart/form-data） | `features/analysis/analysisApi.ts` |
| 4.2 | useAnalysis hook（アップロード→ポーリング→結果取得） | `features/analysis/useAnalysis.ts` |
| 4.3 | アップロード進捗表示（UploadProgress） | UploadProgress.tsx |
| 4.4 | 解析結果の SQLite 保存 | `db/queries.ts` 拡張 |
| 4.5 | KeyBpmDisplay コンポーネント | KeyBpmDisplay.tsx |
| 4.6 | ChordProgressionList コンポーネント（テーブル表示） | ChordProgressionList.tsx |
| 4.7 | ChordBadge コンポーネント（コード種別色分け） | ChordBadge.tsx |
| 4.8 | 解析結果詳細画面（`analysis/[id].tsx`）組み立て | analysis/[id].tsx |

**Week 4 検証:**
- 実際の FastAPI バックエンドとの E2E テスト
- 解析結果の SQLite 保存・復元確認
- エラーハンドリング（ネットワークエラー、タイムアウト）

---

### Week 5: 可視化（波形・クロマグラム・タイムライン）

| # | タスク | 成果物 |
|---|-------|--------|
| 5.1 | react-native-skia セットアップ | 依存関係インストール |
| 5.2 | WaveformView（PCM データ → Skia Path 描画） | WaveformView.tsx |
| 5.3 | 波形上の現在再生位置インジケーター | WaveformView 拡張 |
| 5.4 | ChromagramView（12 音 × 時間のヒートマップ） | ChromagramView.tsx |
| 5.5 | ChordTimeline（コードセグメントをタイムライン描画） | ChordTimeline.tsx |
| 5.6 | 再生位置とのリアルタイム同期 | Reanimated SharedValue 連携 |
| 5.7 | ピンチズーム・パンジェスチャー対応 | react-native-gesture-handler |

**Week 5 検証:**
- 60fps での波形スクロール・更新確認
- クロマグラムの色精度確認
- ジェスチャー操作の応答性テスト

---

### Week 6: 歌詞表示・同期・ライブラリ画面

| # | タスク | 成果物 |
|---|-------|--------|
| 6.1 | LyricsView（歌詞タイムスタンプ表示） | LyricsView.tsx |
| 6.2 | LyricLine（現在行ハイライト + 自動スクロール） | LyricLine.tsx |
| 6.3 | SyncedView（コード + 歌詞並列同期表示） | SyncedView.tsx |
| 6.4 | useSyncedPlayback hook（再生位置→現在コード/歌詞算出） | useSyncedPlayback.ts |
| 6.5 | ライブラリ画面（解析履歴一覧） | library.tsx |
| 6.6 | useAnalysisHistory hook（SQLite クエリ + ページネーション） | useAnalysisHistory.ts |
| 6.7 | 検索・フィルター機能 | ライブラリ画面拡張 |
| 6.8 | お気に入り機能 | SQLite + UI |
| 6.9 | スワイプ削除 | FlashList + Reanimated |

**Week 6 検証:**
- 歌詞の自動スクロールが再生位置と正確に同期するか
- コード+歌詞同期表示の時間精度
- ライブラリの 100 件以上でのパフォーマンス

---

### Week 7: 設定・オフライン・仕上げ

| # | タスク | 成果物 |
|---|-------|--------|
| 7.1 | 設定画面 UI 実装 | settings.tsx |
| 7.2 | コードタイプフィルター永続化（MMKV） | useSettingsStore 拡張 |
| 7.3 | ダーク/ライトテーマ切替 | NativeWind dark mode |
| 7.4 | オフラインモード表示（ネットワーク状態検出） | NetInfo 統合 |
| 7.5 | オフライン時のキャッシュ済み結果表示 | SQLite 読み出し |
| 7.6 | エクスポート機能（JSON / テキスト） | expo-sharing |
| 7.7 | エラーバウンダリ・クラッシュレポート | Sentry 統合 |
| 7.8 | アプリアイコン・スプラッシュスクリーン設定 | assets/ + app.json |
| 7.9 | Haptic フィードバック（コードタップ時等） | expo-haptics |

**Week 7 検証:**
- オフライン状態でのアプリ全機能動作確認
- テーマ切替の全画面反映確認
- エクスポートファイルの内容検証

---

### Week 8: テスト・最適化・リリース準備

| # | タスク | 成果物 |
|---|-------|--------|
| 8.1 | ユニットテスト（hooks, utils, stores） | `__tests__/` |
| 8.2 | コンポーネントテスト（React Native Testing Library） | `__tests__/components/` |
| 8.3 | E2E テスト（Maestro） | `.maestro/` テストフロー |
| 8.4 | パフォーマンスプロファイリング（Flipper / React DevTools） | ボトルネック特定・修正 |
| 8.5 | バンドルサイズ最適化（unused imports 削除等） | bundle 分析 |
| 8.6 | EAS Build (production プロファイル) | iOS/Android バイナリ |
| 8.7 | EAS Submit（TestFlight / Google Play 内部テスト） | ストア申請 |
| 8.8 | OTA Update チャネル設定 | EAS Update 設定 |

---

## 7. API 連携設計

### 7.1 エンドポイント（Phase 2 FastAPI 想定）

```typescript
// services/api/endpoints.ts

/** 音声ファイルアップロード → 解析ジョブ作成 */
POST   /api/v1/analysis
  Body: FormData { file: audio/mpeg | audio/wav }
  Query: { lyrics?: boolean, language?: "auto" | "ja" | "en" }
  Response: { job_id: string, status: "queued" }

/** 解析ジョブ状態確認（ポーリング） */
GET    /api/v1/analysis/{job_id}/status
  Response: { status: "queued" | "processing" | "completed" | "failed", progress?: number }

/** 解析結果取得 */
GET    /api/v1/analysis/{job_id}
  Response: AnalysisResult & { transcription?: TranscriptionResult }

/** 解析履歴一覧 */
GET    /api/v1/analysis
  Query: { page?: number, limit?: number, sort?: "created_at" }
  Response: { items: AnalysisResult[], total: number }

/** 解析結果削除 */
DELETE /api/v1/analysis/{job_id}
  Response: { success: boolean }
```

### 7.2 ポーリング戦略

```typescript
// features/analysis/useAnalysis.ts

/**
 * 解析ジョブのポーリング戦略:
 * - 初回 1 秒間隔で 10 回
 * - その後 3 秒間隔で 60 回
 * - 最大 3 分でタイムアウト
 * - completed / failed でポーリング停止
 */
const useAnalysisPolling = (jobId: string) => {
  return useQuery({
    queryKey: ["analysis", "status", jobId],
    queryFn: () => fetchAnalysisStatus(jobId),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.status === "completed" || data.status === "failed") {
        return false; // ポーリング停止
      }
      return data.status === "queued" ? 1000 : 3000;
    },
    enabled: !!jobId,
  });
};
```

### 7.3 アップロード（大容量対応）

```typescript
// features/analysis/analysisApi.ts

/**
 * 音声ファイルアップロード
 * - 10MB 以上: チャンクアップロード検討（Phase 2 API 側で対応）
 * - アップロード進捗: Axios onUploadProgress
 * - タイムアウト: 120 秒
 */
const uploadAudio = async (
  fileUri: string,
  options: { lyrics: boolean; language: string },
  onProgress: (percent: number) => void
): Promise<{ job_id: string }> => {
  const formData = new FormData();
  formData.append("file", {
    uri: fileUri,
    type: "audio/mpeg",
    name: fileUri.split("/").pop(),
  } as any);

  const response = await apiClient.post("/analysis", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    params: { lyrics: options.lyrics, language: options.language },
    timeout: 120_000,
    onUploadProgress: (e) => {
      if (e.total) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return response.data;
};
```

---

## 8. オフライン対応

### 8.1 データフロー

```
┌─────────────────────────────────────┐
│           オンライン時               │
│                                     │
│  ファイル選択 → API アップロード      │
│       → ポーリング → 結果取得        │
│       → SQLite 保存 → UI 表示       │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│          オフライン時                │
│                                     │
│  ライブラリ → SQLite 読み出し        │
│       → キャッシュ済み結果表示        │
│  新規解析 → 「オフラインです」表示    │
└─────────────────────────────────────┘
```

### 8.2 SQLite スキーマ

```sql
-- db/schema.ts → SQL 表現

CREATE TABLE analyses (
  id            TEXT PRIMARY KEY,          -- job_id (UUID)
  file_name     TEXT NOT NULL,
  file_uri      TEXT,                      -- ローカルキャッシュパス
  key           TEXT NOT NULL,             -- "C", "Am"
  scale         TEXT NOT NULL,             -- "major", "minor"
  bpm           REAL NOT NULL,
  duration      REAL NOT NULL,
  is_favorite   INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE TABLE chord_segments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  chord         TEXT NOT NULL,             -- "Am7", "F#dim"
  start_time    REAL NOT NULL,
  end_time      REAL NOT NULL,
  confidence    REAL NOT NULL
);

CREATE TABLE lyric_segments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  text          TEXT NOT NULL,
  start_time    REAL NOT NULL,
  end_time      REAL NOT NULL,
  confidence    REAL NOT NULL,
  language      TEXT NOT NULL
);

CREATE TABLE beats (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  time          REAL NOT NULL
);

CREATE INDEX idx_chords_analysis ON chord_segments(analysis_id);
CREATE INDEX idx_lyrics_analysis ON lyric_segments(analysis_id);
CREATE INDEX idx_beats_analysis ON beats(analysis_id);
```

### 8.3 キャッシュ戦略

| データ | ストレージ | TTL | 戦略 |
|--------|-----------|-----|------|
| 解析結果 | expo-sqlite | 無期限 | ユーザーが明示的に削除するまで保持 |
| ユーザー設定 | MMKV | 無期限 | 即座に永続化 |
| API レスポンスキャッシュ | TanStack Query | 5 分 | staleTime + gcTime |
| 音声ファイル | expo-file-system | 7 日 | LRU、最大 500MB |

---

## 9. 音声処理戦略

### 9.1 再生エンジン: react-native-track-player

```typescript
// services/audio/trackPlayer.ts

import TrackPlayer, { Capability, AppKilledPlaybackBehavior } from "react-native-track-player";

export const setupTrackPlayer = async () => {
  await TrackPlayer.setupPlayer({
    maxCacheSize: 1024 * 50, // 50MB
  });

  await TrackPlayer.updateOptions({
    capabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SeekTo,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
    ],
    compactCapabilities: [Capability.Play, Capability.Pause, Capability.SeekTo],
    android: {
      appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification,
    },
  });
};
```

### 9.2 波形データ取得: expo-audio

```typescript
// features/audio/useWaveformData.ts

import { useAudioSampleListener } from "expo-audio";

/**
 * PCM サンプルデータを受信し波形描画用に加工
 * - チャンネル 0 のデータを使用（モノラル）
 * - バッファリングして一定間隔で UI 更新
 */
export const useWaveformData = () => {
  const [samples, setSamples] = useState<Float32Array>(new Float32Array(0));

  useAudioSampleListener(player, (data) => {
    // data.channels[0].frames: Float32Array (-1.0 ~ 1.0)
    const channelData = data.channels[0].frames;
    // ダウンサンプリングして描画用バッファに追加
    const downsampled = downsample(channelData, targetLength);
    setSamples((prev) => concatenate(prev, downsampled));
  });

  return samples;
};
```

### 9.3 FFT データ取得（将来的なオンデバイス解析用）: react-native-audio-api

```typescript
// services/audio/audioAnalyzer.ts

import { AudioContext } from "react-native-audio-api";

/**
 * Web Audio API 準拠の FFT 解析
 * - Phase 4 では可視化目的のみ
 * - 将来的にオンデバイスコード認識に拡張可能
 */
export const createAnalyzer = () => {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;

  return {
    getFrequencyData: () => {
      const data = new Float32Array(analyser.frequencyBinCount);
      analyser.getFloatFrequencyData(data);
      return data;
    },
    getTimeDomainData: () => {
      const data = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      return data;
    },
  };
};
```

---

## 10. 可視化実装

### 10.1 技術選定: react-native-skia

Skia を選定した理由:
- **GPU 加速**: ネイティブ Canvas API で 60fps 描画
- **宣言的 API**: React コンポーネントとして記述可能
- **Path 操作**: 波形描画に最適な Bézier カーブ、Line パス
- **カラーフィルター**: クロマグラムのヒートマップ表現

### 10.2 波形描画

```typescript
// components/audio/WaveformView.tsx (概略)

import { Canvas, Path, Skia, Line } from "@shopify/react-native-skia";

/**
 * 波形コンポーネント
 * - PCM データを Skia Path に変換
 * - 現在再生位置にインジケーターライン表示
 * - ピンチズームでタイムレンジ変更
 */
const WaveformView = ({ samples, currentTime, duration }: Props) => {
  const path = useMemo(() => {
    const p = Skia.Path.Make();
    const width = canvasWidth;
    const height = canvasHeight / 2;

    samples.forEach((sample, i) => {
      const x = (i / samples.length) * width;
      const y = height + sample * height;
      if (i === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    });

    return p;
  }, [samples]);

  const indicatorX = (currentTime / duration) * canvasWidth;

  return (
    <Canvas style={{ width: canvasWidth, height: canvasHeight }}>
      <Path path={path} color="#6366f1" style="stroke" strokeWidth={1} />
      <Line p1={{ x: indicatorX, y: 0 }} p2={{ x: indicatorX, y: canvasHeight }}
            color="#f43f5e" strokeWidth={2} />
    </Canvas>
  );
};
```

### 10.3 クロマグラム

```typescript
// components/chord/ChromagramView.tsx (概略)

/**
 * 12 音 × 時間フレームのヒートマップ
 * - Y 軸: C, C#, D, ..., B（12 音）
 * - X 軸: 時間
 * - 色: エネルギー強度（青→黄→赤）
 * - Skia Rect + ColorFilter で描画
 */
```

### 10.4 コードタイムライン

```typescript
// components/chord/ChordTimeline.tsx (概略)

/**
 * コードセグメントをタイムライン上にブロック表示
 * - 各コードの幅 = (end_time - start_time) / duration * canvasWidth
 * - コードタイプごとに色分け（Major: 青, Minor: 緑, 7th: 紫, etc.）
 * - 信頼度を透明度で表現
 * - タップでそのコードの時間位置にシーク
 */
```

---

## 11. パフォーマンス最適化

### 11.1 レンダリング最適化

| 課題 | 対策 |
|------|------|
| コードリストの大量レンダー | FlashList（RecyclerListView ベース）使用 |
| 波形の毎フレーム更新 | Reanimated SharedValue + Skia のダイレクトバインド |
| 不要な再レンダー | React.memo + Zustand selector |
| 歌詞スクロール | FlatList の `getItemLayout` で仮想化 |

### 11.2 メモリ管理

| 課題 | 対策 |
|------|------|
| 長時間音声の波形データ | ダウンサンプリング（可視範囲のみ詳細化） |
| SQLite 大量クエリ | ページネーション（50 件ずつ） |
| 画像キャッシュ | expo-image の自動メモリ管理 |

### 11.3 起動時間短縮

| 施策 | 効果 |
|------|------|
| Hermes v1 有効化 | JS パース・実行時間の大幅短縮 |
| TurboModules | ネイティブモジュール遅延ロード |
| react-native-track-player 遅延初期化 | 初回再生時にのみ初期化 |
| expo-sqlite 遅延オープン | ライブラリ画面アクセス時にのみ接続 |

---

## 12. テスト戦略

### 12.1 テストピラミッド

```
         ┌─────────┐
         │  E2E    │ ← Maestro（3〜5 フロー）
         │ テスト   │
        ┌┴─────────┴┐
        │ 統合テスト  │ ← React Native Testing Library
        │            │   （画面単位、10〜15 件）
       ┌┴────────────┴┐
       │ ユニットテスト │ ← Jest（hooks, utils, stores）
       │              │   （50〜80 件）
       └──────────────┘
```

### 12.2 テスト対象と方針

| レイヤー | ツール | 対象 |
|---------|--------|------|
| ユニット | Jest + ts-jest | hooks, stores, utils, db/queries |
| コンポーネント | @testing-library/react-native | 各 UI コンポーネントの表示・インタラクション |
| 統合 | @testing-library/react-native + MSW | 画面単位の API 連携フロー |
| E2E | Maestro | ファイル選択→解析→結果表示の一連のフロー |

### 12.3 Maestro E2E テストフロー例

```yaml
# .maestro/analysis-flow.yaml
appId: com.syynamon.app
---
- launchApp
- tapOn: "ファイルを選択"
- tapOn: "test-audio.mp3"        # テスト用音声
- assertVisible: "解析中..."
- waitForAnimationToEnd
- assertVisible: "Key:"
- assertVisible: "BPM:"
- scrollDown
- assertVisible: "コード進行"
```

---

## 13. デプロイ・リリース

### 13.1 EAS Build プロファイル

```json
// eas.json
{
  "cli": { "version": ">= 15.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true },
      "env": { "API_BASE_URL": "http://localhost:8000" }
    },
    "preview": {
      "distribution": "internal",
      "env": { "API_BASE_URL": "https://staging-api.syynamon.app" }
    },
    "production": {
      "distribution": "store",
      "env": { "API_BASE_URL": "https://api.syynamon.app" },
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your-apple-id@example.com",
        "ascAppId": "1234567890",
        "appleTeamId": "XXXXXXXXXX"
      },
      "android": {
        "serviceAccountKeyPath": "./google-services.json",
        "track": "internal"
      }
    }
  }
}
```

### 13.2 リリースフロー

```
 開発ブランチ
     │
     ▼
 ┌─────────────────┐
 │ PR → main マージ │
 └────────┬────────┘
          │
          ▼
 ┌─────────────────────────┐
 │ EAS Build (preview)      │ ← 内部テスト用ビルド
 │ → TestFlight / 内部テスト │
 └────────┬────────────────┘
          │ QA 通過
          ▼
 ┌─────────────────────────┐
 │ EAS Build (production)   │ ← ストア提出用ビルド
 │ → EAS Submit             │
 └────────┬────────────────┘
          │
          ▼
 ┌─────────────────────────┐
 │ App Store / Google Play  │ ← 審査 → 公開
 └────────┬────────────────┘
          │ 公開後の修正
          ▼
 ┌─────────────────────────┐
 │ EAS Update (OTA)         │ ← JS のみの修正はバイナリ再提出不要
 │ Hermes バイトコード差分   │   （ダウンロードサイズ削減）
 └─────────────────────────┘
```

### 13.3 環境変数管理

```
.env.development    → ローカル開発用
.env.preview        → ステージング用
.env.production     → 本番用
```

| 変数 | 用途 |
|------|------|
| `API_BASE_URL` | FastAPI バックエンド URL |
| `SENTRY_DSN` | クラッシュレポート |
| `EAS_PROJECT_ID` | EAS プロジェクト識別子 |

---

## 14. 依存関係・リスク

### 14.1 Phase 2/3 への依存

| 依存項目 | Phase | 影響 | 回避策 |
|---------|-------|------|--------|
| FastAPI 解析 API | Phase 2 | 解析リクエスト不可 | MSW でモック API、JSON ファイルでスタブデータ |
| 認証基盤 | Phase 2/3 | ログイン不可 | 認証なしモードで開発、後から認証レイヤー追加 |
| WebSocket 進捗通知 | Phase 2 | リアルタイム進捗不可 | HTTP ポーリングで代替（上記 7.2 参照） |

### 14.2 技術リスク

| リスク | 影響度 | 発生確率 | 対策 |
|--------|--------|---------|------|
| react-native-audio-api の安定性 | 中 | 中 | expo-audio のみで PCM 取得にフォールバック |
| Skia の大量データ描画パフォーマンス | 中 | 低 | LOD（Level of Detail）でズームレベルに応じたデータ量調整 |
| react-native-track-player と Expo SDK 互換性 | 高 | 低 | expo-audio のみでの再生にフォールバック可能 |
| 10 分音声のアップロードタイムアウト | 中 | 中 | チャンクアップロード、圧縮（opus）、リトライ |
| App Store 審査リジェクト | 高 | 低 | 審査ガイドライン事前チェック、最小機能セットでの初回提出 |

### 14.3 対応プラットフォーム

| プラットフォーム | 最低バージョン | 備考 |
|----------------|--------------|------|
| iOS | 16.0+ | Expo SDK 55 の最低要件 |
| Android | API 28 (Android 9)+ | Expo SDK 55 の最低要件 |

---

## 補足: Phase 4 以降の拡張候補

以下は Phase 4 完了後に検討する追加機能:

1. **オンデバイス推論** — TensorFlow Lite / ONNX Runtime でコード認識モデルをデバイス上で実行（オフライン解析）
2. **リアルタイム録音解析** — マイク入力→リアルタイムコード表示
3. **Apple Music / Spotify 連携** — ストリーミング楽曲の直接解析
4. **iPad 対応** — Split View、ドラッグ＆ドロップ
5. **Apple Watch コンパニオン** — 現在再生中コード表示
6. **ウィジェット** — iOS ウィジェット / Android ウィジェットで最近の解析結果表示
7. **ソーシャル共有** — コード進行画像の SNS 共有
8. **Guitar Pro / MIDI エクスポート** — コード進行を楽譜ソフト用形式で出力
