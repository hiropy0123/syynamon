# Phase 3: Next.js 16 Web フロントエンド + LLM コード補正 — 詳細実装計画

> **ステータス:** 計画段階（Phase 2 完了後に着手）
> **想定期間:** 6〜8 週間
> **前提:** Phase 2 の FastAPI バックエンド（BTC + madmom + Celery）が稼働していること

---

## 目次

1. [概要とゴール](#1-概要とゴール)
2. [技術スタック](#2-技術スタック)
3. [ディレクトリ構成](#3-ディレクトリ構成)
4. [LLM コード補正エンジン](#4-llm-コード補正エンジン)
5. [フロントエンド設計](#5-フロントエンド設計)
6. [API 設計（BFF レイヤー）](#6-api-設計bff-レイヤー)
7. [状態管理設計](#7-状態管理設計)
8. [コンポーネント詳細設計](#8-コンポーネント詳細設計)
9. [音声可視化・再生](#9-音声可視化再生)
10. [リアルタイム通信](#10-リアルタイム通信)
11. [テスト戦略](#11-テスト戦略)
12. [デプロイ・インフラ](#12-デプロイインフラ)
13. [実装スケジュール](#13-実装スケジュール)
14. [環境変数](#14-環境変数)

---

## 1. 概要とゴール

### Phase 3 の目的

Phase 1（Streamlit プロトタイプ）と Phase 2（FastAPI バックエンド）で構築した音声解析パイプラインに対し、以下を追加する:

1. **LLM によるコード進行の知的補正** — Claude API / Gemini API を用いた音楽理論ベースの後処理
2. **プロダクションレベルの Web UI** — Next.js 16 による高品質なフロントエンド
3. **インタラクティブな編集体験** — 波形同期再生、コード手動修正、歌詞同期表示

### Phase 3 完了時のユーザー体験

```
1. ユーザーが音声ファイルをドラッグ&ドロップでアップロード
2. リアルタイムで解析進捗が表示される（SSE/WebSocket）
3. 解析完了後:
   - 波形上にコード進行がリージョンとして表示（WaveSurfer.js）
   - 歌詞がコードと同期して時間軸でスクロール
   - LLM が異名同音補正・ダイアトニック検証・楽曲構造推定を実施
4. ユーザーがコードを手動で修正（クリックで候補選択）
5. 結果をテキスト / JSON / PDF でエクスポート
```

---

## 2. 技術スタック

### フロントエンド

| カテゴリ | 技術 | バージョン | 備考 |
|---------|------|----------|------|
| フレームワーク | Next.js | 16.x | App Router, Cache Components, Turbopack |
| 言語 | TypeScript | 5.x | strict モード |
| スタイリング | Tailwind CSS | 4.x | CSS-first 設定（`@theme`）|
| UI コンポーネント | shadcn/ui | latest | Radix UI ベース |
| 波形可視化 | WaveSurfer.js | 7.x | @wavesurfer/react |
| アイコン | Lucide React | latest | — |
| フォーム | React Hook Form + Zod | latest | バリデーション |

### 状態管理

| 用途 | ライブラリ | 理由 |
|-----|----------|------|
| グローバル状態（認証、テーマ） | Zustand v5 | Provider 不要、persist ミドルウェア |
| 音声再生・解析結果の細粒度状態 | Jotai v2 | アトム単位の再描画最適化 |
| サーバー状態（API レスポンス） | TanStack Query v5 | キャッシュ、再取得、楽観的更新 |

### バックエンド連携

| カテゴリ | 技術 | 備考 |
|---------|------|------|
| HTTP クライアント | ky / fetch | Next.js BFF 経由 |
| リアルタイム通信 | Server-Sent Events | 解析進捗のプッシュ通知 |
| LLM API | Anthropic SDK (Claude) | 構造化出力で補正結果を取得 |
| LLM API (代替) | Google GenAI SDK (Gemini) | フォールバック / A/B テスト用 |

### 開発ツール

| ツール | 用途 |
|-------|------|
| Biome | Lint + Format（ESLint + Prettier の統合代替） |
| Vitest | ユニットテスト |
| Testing Library | コンポーネントテスト |
| Playwright | E2E テスト |
| Storybook | コンポーネントカタログ（任意） |

---

## 3. ディレクトリ構成

```
frontend/
├── package.json
├── next.config.ts
├── tsconfig.json
├── biome.json                          # Lint + Format 設定
├── app.css                             # Tailwind v4 エントリ + @theme
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # ルートレイアウト（フォント、テーマ）
│   │   ├── page.tsx                    # ランディングページ
│   │   ├── analyze/
│   │   │   └── page.tsx                # アップロード + 解析ページ
│   │   ├── result/
│   │   │   └── [id]/
│   │   │       └── page.tsx            # 解析結果ページ（メインビュー）
│   │   ├── history/
│   │   │   └── page.tsx                # 解析履歴一覧
│   │   └── api/                        # Next.js Route Handlers (BFF)
│   │       ├── analyze/
│   │       │   └── route.ts            # POST: ファイルアップロード → バックエンド転送
│   │       ├── status/
│   │       │   └── [jobId]/
│   │       │       └── route.ts        # GET: SSE で進捗ストリーム
│   │       ├── results/
│   │       │   └── [jobId]/
│   │       │       └── route.ts        # GET: 解析結果取得
│   │       └── llm/
│   │           ├── correct/
│   │           │   └── route.ts        # POST: LLM コード補正
│   │           └── structure/
│   │               └── route.ts        # POST: LLM 楽曲構造推定
│   │
│   ├── components/
│   │   ├── ui/                         # shadcn/ui コンポーネント
│   │   │   ├── button.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── progress.tsx
│   │   │   ├── slider.tsx
│   │   │   ├── tabs.tsx
│   │   │   └── tooltip.tsx
│   │   │
│   │   ├── audio/
│   │   │   ├── AudioUploader.tsx        # ドラッグ&ドロップアップローダー
│   │   │   ├── WaveformViewer.tsx       # WaveSurfer.js 波形表示
│   │   │   ├── PlaybackControls.tsx     # 再生/停止/シークバー
│   │   │   └── AudioPlayer.tsx          # 統合プレイヤー（波形+コントロール）
│   │   │
│   │   ├── chord/
│   │   │   ├── ChordTimeline.tsx        # コード進行タイムライン
│   │   │   ├── ChordEditor.tsx          # コード手動修正UI
│   │   │   ├── ChordBadge.tsx           # 個別コードバッジ
│   │   │   ├── ChordSuggestions.tsx      # LLM 補正候補表示
│   │   │   └── DiatonicIndicator.tsx    # ダイアトニック判定インジケーター
│   │   │
│   │   ├── lyrics/
│   │   │   ├── LyricsSync.tsx           # 歌詞同期スクロール
│   │   │   ├── LyricsEditor.tsx         # 歌詞テキスト編集
│   │   │   └── LyricsChordOverlay.tsx   # 歌詞上コードオーバーレイ
│   │   │
│   │   ├── analysis/
│   │   │   ├── AnalysisMetrics.tsx      # Key/BPM/ビート数等のメトリクス
│   │   │   ├── ProgressTracker.tsx      # 解析進捗バー
│   │   │   ├── ConfidenceGauge.tsx      # 確信度ゲージ
│   │   │   └── StructureMap.tsx         # 楽曲構造マップ（Intro/Verse/Chorus）
│   │   │
│   │   ├── export/
│   │   │   ├── ExportDialog.tsx         # エクスポートダイアログ
│   │   │   └── ExportPreview.tsx        # エクスポートプレビュー
│   │   │
│   │   └── layout/
│   │       ├── Header.tsx               # ヘッダーナビ
│   │       ├── Footer.tsx               # フッター
│   │       └── ThemeToggle.tsx          # ダーク/ライトモード切替
│   │
│   ├── hooks/
│   │   ├── useAudioAnalysis.ts          # 解析ジョブ管理
│   │   ├── useAnalysisProgress.ts       # SSE 進捗購読
│   │   ├── useWaveSurfer.ts             # WaveSurfer.js ラッパー
│   │   ├── usePlayback.ts              # 再生状態管理
│   │   ├── useChordEditor.ts           # コード編集操作
│   │   └── useLLMCorrection.ts         # LLM 補正リクエスト
│   │
│   ├── lib/
│   │   ├── api-client.ts               # バックエンド API クライアント
│   │   ├── llm/
│   │   │   ├── claude.ts               # Claude API 呼び出し
│   │   │   ├── gemini.ts               # Gemini API 呼び出し
│   │   │   ├── prompts.ts              # LLM プロンプトテンプレート
│   │   │   └── schemas.ts              # 構造化出力スキーマ定義
│   │   ├── music-theory.ts             # フロント側音楽理論ユーティリティ
│   │   └── utils.ts                    # 汎用ユーティリティ
│   │
│   ├── stores/
│   │   ├── app-store.ts                # Zustand: グローバル設定
│   │   └── atoms/
│   │       ├── analysis-atoms.ts       # Jotai: 解析結果アトム
│   │       ├── playback-atoms.ts       # Jotai: 再生状態アトム
│   │       └── editor-atoms.ts         # Jotai: 編集状態アトム
│   │
│   └── types/
│       ├── analysis.ts                 # 解析結果型定義
│       ├── chord.ts                    # コード関連型
│       ├── lyrics.ts                   # 歌詞関連型
│       └── api.ts                      # API リクエスト/レスポンス型
│
├── public/
│   ├── fonts/                          # Web フォント
│   └── images/                         # 静的画像
│
└── tests/
    ├── unit/                           # Vitest ユニットテスト
    ├── component/                      # Testing Library
    └── e2e/                            # Playwright E2E
```

---

## 4. LLM コード補正エンジン

### 4.1 アーキテクチャ

LLM 補正は **Next.js の Route Handler（BFF）** 内で実行する。バックエンドを経由せず、フロントエンドサーバーから直接 LLM API を呼ぶことで、レイテンシを最小化し、Phase 2 バックエンドとの結合を疎にする。

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│  ブラウザ     │────→│ Next.js BFF       │────→│ Claude API   │
│  (React)     │←────│ Route Handlers    │←────│ / Gemini API │
└─────────────┘     └──────────────────┘     └──────────────┘
                           │
                           ↓ 解析結果取得
                    ┌──────────────────┐
                    │ FastAPI Backend   │
                    │ (Phase 2)         │
                    └──────────────────┘
```

### 4.2 補正パイプライン（3段階）

#### Stage 1: 異名同音正規化（Enharmonic Normalization）

**目的:** 検出されたコード名をキーに基づいて適切な表記に統一する。

```
入力例: Key=Db Major, コード=[C#, Fm, G#, Ab]
期待出力: [Db, Fm, Ab, Ab]  ← C# → Db, G# → Ab に正規化
```

**プロンプト設計:**

```typescript
// src/lib/llm/prompts.ts

export const ENHARMONIC_PROMPT = `
あなたは音楽理論の専門家です。
検出されたコード進行の異名同音（エンハーモニック）表記を、
指定されたキーに基づいて最も自然な表記に正規化してください。

ルール:
- フラット系キー（F, Bb, Eb, Ab, Db, Gb）→ フラット表記を優先
- シャープ系キー（G, D, A, E, B, F#）→ シャープ表記を優先
- ダイアトニックコードは必ずキーの表記に従う
- ノンダイアトニックコードは文脈で判断する
`;
```

**構造化出力スキーマ:**

```typescript
// src/lib/llm/schemas.ts

export const enharmonicCorrectionSchema = {
  name: "enharmonic_correction",
  schema: {
    type: "object" as const,
    properties: {
      key: { type: "string", description: "正規化後のキー表記" },
      corrections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            position: { type: "integer", description: "コードのインデックス" },
            original: { type: "string", description: "元のコード名" },
            corrected: { type: "string", description: "正規化後のコード名" },
            reason: { type: "string", description: "変更理由" },
          },
          required: ["position", "original", "corrected", "reason"],
        },
      },
    },
    required: ["key", "corrections"],
  },
};
```

#### Stage 2: ダイアトニック検証 + コード補正（Diatonic Validation）

**目的:** 音楽理論的に不自然なコード遷移を検出し、候補を提案する。

```
入力例: Key=C Major, コード=[C, Am, F#, G]
期待出力:
  - F# → F (確信度0.85): "Cメジャーキーのダイアトニック IV は F。
    F# は通常このキーでは出現しない。低確信度の検出ミスの可能性大。"
```

**構造化出力スキーマ:**

```typescript
export const chordCorrectionSchema = {
  name: "chord_correction",
  schema: {
    type: "object" as const,
    properties: {
      analysis_summary: {
        type: "string",
        description: "コード進行全体の分析サマリー",
      },
      corrections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            position: { type: "integer" },
            original_chord: { type: "string" },
            suggested_chord: { type: "string" },
            confidence: { type: "number", minimum: 0, maximum: 1 },
            reasoning: { type: "string" },
            music_theory_rule: {
              type: "string",
              enum: [
                "diatonic_substitution",
                "secondary_dominant_correction",
                "passing_chord_correction",
                "enharmonic_respelling",
                "voice_leading_correction",
                "common_progression_pattern",
                "tension_resolution",
                "other",
              ],
            },
            alternatives: {
              type: "array",
              items: { type: "string" },
              description: "他の候補コード（確信度降順）",
            },
          },
          required: [
            "position",
            "original_chord",
            "suggested_chord",
            "confidence",
            "reasoning",
            "music_theory_rule",
          ],
        },
      },
      overall_progression_quality: {
        type: "number",
        minimum: 0,
        maximum: 1,
        description: "進行全体の音楽理論的妥当性スコア",
      },
    },
    required: [
      "analysis_summary",
      "corrections",
      "overall_progression_quality",
    ],
  },
};
```

#### Stage 3: 楽曲構造推定（Structure Segmentation）

**目的:** コード進行のパターンと繰り返しから楽曲セクション（Intro / Verse / Chorus / Bridge / Outro）を推定する。

```
入力例: コード=[N, N, C, Am, F, G, C, Am, F, G, F, G, Am, C, ...]
期待出力:
  - [0.0s - 4.0s] Intro
  - [4.0s - 20.0s] Verse 1
  - [20.0s - 36.0s] Chorus
  - [36.0s - 52.0s] Verse 2
  - ...
```

**構造化出力スキーマ:**

```typescript
export const structureSegmentationSchema = {
  name: "structure_segmentation",
  schema: {
    type: "object" as const,
    properties: {
      segments: {
        type: "array",
        items: {
          type: "object",
          properties: {
            label: {
              type: "string",
              enum: [
                "Intro",
                "Verse",
                "Pre-Chorus",
                "Chorus",
                "Post-Chorus",
                "Bridge",
                "Interlude",
                "Solo",
                "Outro",
                "Other",
              ],
            },
            section_number: {
              type: "integer",
              description: "同一セクションの通し番号（Verse 1, Verse 2 等）",
            },
            start_time: { type: "number" },
            end_time: { type: "number" },
            chord_pattern: {
              type: "string",
              description: "このセクションの代表的コード進行パターン",
            },
            confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: [
            "label",
            "section_number",
            "start_time",
            "end_time",
            "confidence",
          ],
        },
      },
      form_summary: {
        type: "string",
        description: "楽曲形式の要約（例: 'AABA形式', 'Verse-Chorus形式'）",
      },
    },
    required: ["segments", "form_summary"],
  },
};
```

### 4.3 Claude API 呼び出し実装

```typescript
// src/lib/llm/claude.ts

import Anthropic from "@anthropic-ai/sdk";
import type { ChordSegment, AnalysisMetadata } from "@/types/analysis";
import {
  chordCorrectionSchema,
  enharmonicCorrectionSchema,
  structureSegmentationSchema,
} from "./schemas";
import {
  ENHARMONIC_PROMPT,
  CHORD_CORRECTION_PROMPT,
  STRUCTURE_PROMPT,
} from "./prompts";

const client = new Anthropic();

/**
 * コード進行の異名同音を正規化する
 */
export async function correctEnharmonics(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 2048,
    output_config: {
      format: {
        type: "json_schema",
        json_schema: enharmonicCorrectionSchema,
      },
    },
    messages: [
      {
        role: "user",
        content: `${ENHARMONIC_PROMPT}

キー: ${metadata.key} ${metadata.scale}
BPM: ${metadata.bpm}

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s] ${c.chord} (確信度: ${c.confidence.toFixed(2)})`).join("\n")}`,
      },
    ],
  });

  return JSON.parse(response.content[0].type === "text" ? response.content[0].text : "{}");
}

/**
 * コード進行をダイアトニック理論に基づいて補正する
 */
export async function correctChordProgression(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 4096,
    output_config: {
      format: {
        type: "json_schema",
        json_schema: chordCorrectionSchema,
      },
    },
    messages: [
      {
        role: "user",
        content: `${CHORD_CORRECTION_PROMPT}

キー: ${metadata.key} ${metadata.scale}
BPM: ${metadata.bpm}
拍子: ${metadata.time_signature}

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s - ${c.end_time.toFixed(2)}s] ${c.chord} (確信度: ${c.confidence.toFixed(2)})`).join("\n")}`,
      },
    ],
  });

  return JSON.parse(response.content[0].type === "text" ? response.content[0].text : "{}");
}

/**
 * 楽曲構造を推定する
 */
export async function detectStructure(
  chords: ChordSegment[],
  metadata: AnalysisMetadata,
  duration: number
) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 4096,
    output_config: {
      format: {
        type: "json_schema",
        json_schema: structureSegmentationSchema,
      },
    },
    messages: [
      {
        role: "user",
        content: `${STRUCTURE_PROMPT}

楽曲情報:
- キー: ${metadata.key} ${metadata.scale}
- BPM: ${metadata.bpm}
- 全体長: ${duration.toFixed(1)}秒

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s - ${c.end_time.toFixed(2)}s] ${c.chord}`).join("\n")}`,
      },
    ],
  });

  return JSON.parse(response.content[0].type === "text" ? response.content[0].text : "{}");
}
```

### 4.4 Gemini API フォールバック実装

```typescript
// src/lib/llm/gemini.ts

import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

/**
 * Gemini でコード進行を補正する（Claude のフォールバック）
 */
export async function correctChordProgressionGemini(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
) {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `${CHORD_CORRECTION_PROMPT}
キー: ${metadata.key} ${metadata.scale}
コード進行: ${chords.map((c) => c.chord).join(" | ")}`,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          corrections: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                position: { type: SchemaType.INTEGER },
                original: { type: SchemaType.STRING },
                corrected: { type: SchemaType.STRING },
                confidence: { type: SchemaType.NUMBER },
                reason: { type: SchemaType.STRING },
              },
              required: ["position", "original", "corrected", "confidence", "reason"],
            },
          },
        },
        required: ["corrections"],
      },
    },
  });

  return JSON.parse(result.response.text());
}
```

### 4.5 LLM 補正 Route Handler

```typescript
// src/app/api/llm/correct/route.ts

import { NextRequest, NextResponse } from "next/server";
import { correctEnharmonics, correctChordProgression } from "@/lib/llm/claude";
import { correctChordProgressionGemini } from "@/lib/llm/gemini";

export async function POST(request: NextRequest) {
  const { chords, metadata, provider = "claude" } = await request.json();

  try {
    // Stage 1: 異名同音正規化
    const enharmonicResult = await correctEnharmonics(chords, metadata);

    // 正規化を適用
    const normalizedChords = applyEnharmonicCorrections(
      chords,
      enharmonicResult.corrections
    );

    // Stage 2: ダイアトニック補正
    let correctionResult;
    if (provider === "gemini") {
      correctionResult = await correctChordProgressionGemini(
        normalizedChords,
        metadata
      );
    } else {
      correctionResult = await correctChordProgression(
        normalizedChords,
        metadata
      );
    }

    return NextResponse.json({
      enharmonic: enharmonicResult,
      correction: correctionResult,
      normalized_chords: normalizedChords,
    });
  } catch (error) {
    // Claude が失敗した場合は Gemini にフォールバック
    if (provider === "claude") {
      try {
        const fallbackResult = await correctChordProgressionGemini(
          chords,
          metadata
        );
        return NextResponse.json({
          correction: fallbackResult,
          provider_used: "gemini_fallback",
        });
      } catch {
        // 両方失敗
      }
    }

    return NextResponse.json(
      { error: "LLM 補正に失敗しました" },
      { status: 500 }
    );
  }
}
```

---

## 5. フロントエンド設計

### 5.1 ページ構成

#### ランディングページ (`/`)

- アプリの概要説明
- 「解析を始める」CTA ボタン → `/analyze` へ遷移
- 最近の解析履歴（ログイン後）

#### 解析ページ (`/analyze`)

```
┌──────────────────────────────────────────────────┐
│  Header: Syynamon                    [History]   │
├──────────────────────────────────────────────────┤
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │                                          │    │
│  │     音声ファイルをドラッグ&ドロップ         │    │
│  │     または クリックして選択               │    │
│  │                                          │    │
│  │     対応形式: MP3, WAV（最大10分）         │    │
│  │                                          │    │
│  └──────────────────────────────────────────┘    │
│                                                  │
│  ┌─ 解析設定 ─────────────────────────────┐      │
│  │ コードタイプ: [x]Major/Minor [x]7th [ ]dim   │
│  │ 歌詞文字起こし: [ON]  言語: [自動検出 v]     │
│  │ LLM 補正: [ON]  プロバイダー: [Claude v]     │
│  └───────────────────────────────────────────┘   │
│                                                  │
│  [ 🔍 解析開始 ]                                  │
│                                                  │
│  ┌─ 進捗 ────────────────────────────────┐       │
│  │ ████████████████░░░░░░░░ 65%          │       │
│  │ ステージ: コード認識中...               │       │
│  └───────────────────────────────────────┘       │
│                                                  │
└──────────────────────────────────────────────────┘
```

#### 結果ページ (`/result/[id]`)

```
┌──────────────────────────────────────────────────────────────┐
│  Header: Syynamon    song.mp3    [Export v]  [History]       │
├──────────────────────────────────────────────────────────────┤
│  Key: C Major | BPM: 120 | ビート: 240 | コード: 60         │
│  確信度: 87% | ダイアトニック: C Dm Em F G Am Bdim           │
├──────────────────────────────────────────────────────────────┤
│  ┌─ 波形 + コード ──────────────────────────────────────┐    │
│  │  [▶] 0:00 ━━━━━━━━━━━━━━━━━━━━━━━━━━━ 3:45          │    │
│  │  ┌────────────────────────────────────────────────┐  │    │
│  │  │ ~~~wave~~~form~~~with~~~chord~~~regions~~~~~    │  │    │
│  │  │ |  C  |  Am  |   F   |  G  |  C  | Am | ...   │  │    │
│  │  └────────────────────────────────────────────────┘  │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                              │
│  [コード進行] [歌詞] [コード+歌詞] [楽曲構造]                    │
│  ┌───────────────────────────────────────────────────────┐   │
│  │  Verse 1                                              │   │
│  │  ┌─────┬─────┬─────┬─────┐                           │   │
│  │  │  C  │ Am  │  F  │  G  │  ← クリックで編集          │   │
│  │  └─────┴─────┴─────┴─────┘                           │   │
│  │  Chorus                                               │   │
│  │  ┌─────┬─────┬─────┬─────┐                           │   │
│  │  │  F  │  G  │ Am  │  C  │                           │   │
│  │  └─────┴─────┴─────┴─────┘                           │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─ LLM 補正提案 ───────────────────────────────────────┐    │
│  │ ⚠ 3件の補正候補があります                [すべて適用]    │    │
│  │                                                      │    │
│  │ #12: F#  →  F  (確信度 0.85)                         │    │
│  │     理由: CメジャーのIVはF。検出ミスの可能性。         │    │
│  │     [適用] [無視] [他の候補...]                        │    │
│  └──────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

### 5.2 Tailwind CSS v4 テーマ設定

```css
/* app.css */
@import "tailwindcss";

@theme {
  /* カラーパレット */
  --color-primary: oklch(0.65 0.2 260);        /* ブルーバイオレット */
  --color-primary-light: oklch(0.85 0.12 260);
  --color-primary-dark: oklch(0.45 0.2 260);

  --color-accent: oklch(0.75 0.18 150);        /* ミントグリーン */
  --color-accent-light: oklch(0.9 0.1 150);

  --color-surface: oklch(0.98 0.005 260);      /* ライトモード背景 */
  --color-surface-dark: oklch(0.15 0.01 260);  /* ダークモード背景 */

  /* コード確信度カラー */
  --color-confidence-high: oklch(0.7 0.18 145);    /* 緑 */
  --color-confidence-medium: oklch(0.75 0.15 85);  /* 黄 */
  --color-confidence-low: oklch(0.65 0.2 25);      /* 赤 */

  /* 楽曲構造セクションカラー */
  --color-section-intro: oklch(0.7 0.12 200);
  --color-section-verse: oklch(0.7 0.15 260);
  --color-section-chorus: oklch(0.7 0.18 330);
  --color-section-bridge: oklch(0.7 0.15 50);

  /* フォント */
  --font-sans: 'Inter', 'Noto Sans JP', sans-serif;
  --font-mono: 'JetBrains Mono', 'Noto Sans JP', monospace;

  /* ブレークポイント */
  --breakpoint-xs: 475px;
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
}
```

---

## 6. API 設計（BFF レイヤー）

Next.js Route Handlers が **Backend For Frontend (BFF)** として機能し、以下を担当する:

1. **FastAPI バックエンドへのプロキシ** — CORS 回避、認証ヘッダー付与
2. **LLM API 呼び出し** — API キーの秘匿（サーバーサイドのみ）
3. **SSE ストリーム変換** — バックエンドの WebSocket をブラウザ向け SSE に変換

### Route Handler 一覧

| エンドポイント | メソッド | 役割 |
|-------------|--------|------|
| `/api/analyze` | POST | 音声ファイルを FastAPI に転送、ジョブ ID 返却 |
| `/api/status/[jobId]` | GET | SSE で解析進捗をストリーム |
| `/api/results/[jobId]` | GET | 解析結果（コード + 歌詞 + メタ）を取得 |
| `/api/llm/correct` | POST | LLM コード補正（Stage 1 + 2） |
| `/api/llm/structure` | POST | LLM 楽曲構造推定（Stage 3） |
| `/api/export/[jobId]` | GET | 各種フォーマットでエクスポート |

### SSE 進捗ストリーム実装

```typescript
// src/app/api/status/[jobId]/route.ts

import { NextRequest } from "next/server";

const BACKEND_URL = process.env.BACKEND_API_URL!;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (data: object) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      };

      // バックエンドの WebSocket に接続して進捗を中継
      const ws = new WebSocket(`${BACKEND_URL.replace("http", "ws")}/ws/progress/${jobId}`);

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        sendEvent(data);

        if (data.status === "completed" || data.status === "failed") {
          ws.close();
          controller.close();
        }
      };

      ws.onerror = () => {
        sendEvent({ status: "error", message: "接続エラー" });
        controller.close();
      };

      // クライアント切断時のクリーンアップ
      request.signal.addEventListener("abort", () => {
        ws.close();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
```

---

## 7. 状態管理設計

### 7.1 Zustand ストア（グローバル状態）

```typescript
// src/stores/app-store.ts

import { create } from "zustand";
import { persist, devtools } from "zustand/middleware";

interface AppStore {
  // テーマ
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  // 解析設定（ページ遷移しても保持）
  analysisSettings: {
    chordTypes: string[];
    confidenceThreshold: number;
    enableLyrics: boolean;
    lyricsLanguage: "auto" | "ja" | "en";
    enableLLMCorrection: boolean;
    llmProvider: "claude" | "gemini";
  };
  updateSettings: (settings: Partial<AppStore["analysisSettings"]>) => void;

  // 現在のジョブ
  currentJobId: string | null;
  setCurrentJobId: (id: string | null) => void;
}

export const useAppStore = create<AppStore>()(
  devtools(
    persist(
      (set) => ({
        theme: "system",
        setTheme: (theme) => set({ theme }),

        analysisSettings: {
          chordTypes: ["Major/Minor", "7th"],
          confidenceThreshold: 0.3,
          enableLyrics: true,
          lyricsLanguage: "auto",
          enableLLMCorrection: true,
          llmProvider: "claude",
        },
        updateSettings: (settings) =>
          set((state) => ({
            analysisSettings: { ...state.analysisSettings, ...settings },
          })),

        currentJobId: null,
        setCurrentJobId: (id) => set({ currentJobId: id }),
      }),
      { name: "syynamon-app" }
    )
  )
);
```

### 7.2 Jotai アトム（細粒度状態）

```typescript
// src/stores/atoms/playback-atoms.ts

import { atom } from "jotai";
import type { ChordSegment } from "@/types/chord";

/** 現在の再生位置（秒） — WaveSurfer の audioprocess イベントで高頻度更新 */
export const playbackTimeAtom = atom(0);

/** 再生中かどうか */
export const isPlayingAtom = atom(false);

/** 現在再生位置のコード（派生アトム） */
export const currentChordAtom = atom((get) => {
  const time = get(playbackTimeAtom);
  const chords = get(chordsAtom);
  return chords.find(
    (c) => c.start_time <= time && time < c.end_time
  ) ?? null;
});

/** 現在再生位置の歌詞セグメント（派生アトム） */
export const currentLyricAtom = atom((get) => {
  const time = get(playbackTimeAtom);
  const lyrics = get(lyricsAtom);
  return lyrics.find(
    (l) => l.start_time <= time && time < l.end_time
  ) ?? null;
});
```

```typescript
// src/stores/atoms/analysis-atoms.ts

import { atom } from "jotai";
import type { ChordSegment } from "@/types/chord";
import type { LyricSegment } from "@/types/lyrics";
import type { StructureSegment, AnalysisMetadata } from "@/types/analysis";

/** コード進行（編集可能） */
export const chordsAtom = atom<ChordSegment[]>([]);

/** 歌詞セグメント */
export const lyricsAtom = atom<LyricSegment[]>([]);

/** 楽曲構造セグメント */
export const structureAtom = atom<StructureSegment[]>([]);

/** 解析メタデータ */
export const metadataAtom = atom<AnalysisMetadata | null>(null);

/** LLM 補正候補 */
export const llmCorrectionsAtom = atom<LLMCorrection[]>([]);

/** 編集履歴（Undo/Redo 用） */
export const editHistoryAtom = atom<EditAction[]>([]);
```

```typescript
// src/stores/atoms/editor-atoms.ts

import { atom } from "jotai";

/** 現在選択中のコードセグメントのインデックス */
export const selectedChordIndexAtom = atom<number | null>(null);

/** コード編集モードが有効か */
export const isEditModeAtom = atom(false);

/** コード編集の書き込みアトム */
export const updateChordAtom = atom(
  null,
  (get, set, update: { index: number; newChord: string }) => {
    const chords = [...get(chordsAtom)];
    const oldChord = chords[update.index];

    // 編集履歴に記録
    const history = get(editHistoryAtom);
    set(editHistoryAtom, [
      ...history,
      {
        type: "chord_edit",
        index: update.index,
        before: oldChord.chord,
        after: update.newChord,
      },
    ]);

    // コード更新
    chords[update.index] = { ...oldChord, chord: update.newChord };
    set(chordsAtom, chords);
  }
);
```

---

## 8. コンポーネント詳細設計

### 8.1 AudioUploader

```
責務: ファイルのドラッグ&ドロップ / クリック選択
Props: onFileSelected(file: File) → void
状態: isDragging, isUploading, uploadProgress
バリデーション:
  - ファイルタイプ: audio/mpeg, audio/wav
  - ファイルサイズ: 最大 50MB
  - 長さ: 最大 10 分（サーバーサイドで検証）
UI:
  - ドロップゾーン（破線枠、ドラッグ中ハイライト）
  - ファイル情報プレビュー（名前、サイズ、フォーマット）
  - アップロード進捗バー
```

### 8.2 WaveformViewer

```
責務: WaveSurfer.js による波形表示 + コードリージョン
依存: @wavesurfer/react, wavesurfer.js
Props:
  - audioUrl: string
  - chords: ChordSegment[]
  - beats: number[]
  - structure?: StructureSegment[]
  - onTimeUpdate(time: number) → void
  - onChordClick(index: number) → void
機能:
  - 波形描画（カスタムカラー）
  - コードセグメントをリージョンとして表示（色=確信度）
  - ビート位置にマーカー表示
  - 楽曲構造セクションの背景色帯
  - ズームイン/アウト
  - 再生位置カーソル
  - クリックでシーク
プラグイン:
  - RegionsPlugin（コードリージョン + ビートマーカー）
  - TimelinePlugin（タイムルーラー）
  - HoverPlugin（ホバー時のタイム表示）
  - MinimapPlugin（ズーム時のミニマップ）
```

### 8.3 ChordEditor

```
責務: コードの手動修正インターフェース
Props:
  - chord: ChordSegment
  - keyInfo: { key: string, scale: string }
  - onUpdate(newChord: string) → void
UI:
  - 現在のコード表示（大きなバッジ）
  - ダイアトニックコード候補ボタン群（1クリック選択）
  - ノンダイアトニック入力フィールド（自由入力）
  - LLM 提案がある場合: 提案バッジ + 理由ツールチップ
  - 確信度インジケーター
状態: isEditing, inputValue, suggestions
```

### 8.4 LyricsSync

```
責務: 再生位置に同期した歌詞スクロール表示
Props:
  - lyrics: LyricSegment[]
  - chords: ChordSegment[]
  - currentTime: number
  - onSegmentClick(time: number) → void
UI:
  - 歌詞テキストの縦スクロールリスト
  - 現在再生中のセグメントがハイライト（太字 + 背景色）
  - 各セグメントの上にコード名をオーバーレイ
  - 単語レベルのハイライト（カラオケ風）
  - 自動スクロール（現在位置を中央に保持）
  - クリックでその時点にシーク
```

### 8.5 ProgressTracker

```
責務: 解析ジョブの進捗をリアルタイム表示
Props:
  - jobId: string
  - onComplete(resultId: string) → void
  - onError(error: string) → void
UI:
  - 全体プログレスバー（パーセンテージ）
  - ステージ一覧（各ステージの完了状態）
    1. 音声読み込み → ✅
    2. ボーカル分離 → ✅
    3. ビート検出   → ✅
    4. コード認識   → ⏳ 処理中...
    5. 歌詞文字起こし → ⬜ 待機中
    6. LLM 補正    → ⬜ 待機中
  - 経過時間 / 推定残り時間
  - キャンセルボタン
内部: useAnalysisProgress フック（SSE 購読）
```

### 8.6 StructureMap

```
責務: 楽曲構造の視覚的マップ表示
Props:
  - structure: StructureSegment[]
  - duration: number
  - currentTime: number
  - onSectionClick(time: number) → void
UI:
  - 水平バー形式のセクションマップ
  - 各セクションがカラーコード付きブロック
  - セクションラベル（Intro / Verse 1 / Chorus / ...）
  - 現在再生位置のインジケーター
  - クリックでそのセクション先頭にシーク
  - ホバーでセクション詳細ツールチップ
```

### 8.7 ExportDialog

```
責務: 解析結果のエクスポート
対応フォーマット:
  - テキスト（コード進行 + 歌詞同期テキスト）
  - JSON（全データ構造化）
  - SRT（字幕形式歌詞）
  - PDF（印刷用コード譜）※ 将来対応
  - ChordPro（.chopro 形式）※ 将来対応
UI:
  - フォーマット選択ラジオボタン
  - プレビューエリア
  - ダウンロードボタン
  - クリップボードコピー
```

---

## 9. 音声可視化・再生

### 9.1 WaveSurfer.js 統合

```typescript
// src/hooks/useWaveSurfer.ts

import { useRef, useMemo, useCallback, useEffect } from "react";
import { useWavesurfer } from "@wavesurfer/react";
import RegionsPlugin from "wavesurfer.js/dist/plugins/regions";
import TimelinePlugin from "wavesurfer.js/dist/plugins/timeline";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover";
import MinimapPlugin from "wavesurfer.js/dist/plugins/minimap";
import { useSetAtom } from "jotai";
import { playbackTimeAtom, isPlayingAtom } from "@/stores/atoms/playback-atoms";
import type { ChordSegment } from "@/types/chord";

const CONFIDENCE_COLORS = {
  high: "rgba(34, 197, 94, 0.3)",   // 緑
  medium: "rgba(234, 179, 8, 0.3)", // 黄
  low: "rgba(239, 68, 68, 0.3)",    // 赤
};

function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.7) return CONFIDENCE_COLORS.high;
  if (confidence >= 0.4) return CONFIDENCE_COLORS.medium;
  return CONFIDENCE_COLORS.low;
}

export function useSyynamonWaveSurfer(audioUrl: string, chords: ChordSegment[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const setPlaybackTime = useSetAtom(playbackTimeAtom);
  const setIsPlaying = useSetAtom(isPlayingAtom);

  const regionsPlugin = useMemo(() => RegionsPlugin.create(), []);

  const plugins = useMemo(
    () => [
      regionsPlugin,
      TimelinePlugin.create(),
      HoverPlugin.create({ lineColor: "#6366f1", labelSize: 12 }),
      MinimapPlugin.create({ height: 30, waveColor: "#ddd", progressColor: "#999" }),
    ],
    [regionsPlugin]
  );

  const { wavesurfer, isPlaying, currentTime } = useWavesurfer({
    container: containerRef,
    url: audioUrl,
    waveColor: "#94a3b8",
    progressColor: "#6366f1",
    cursorColor: "#6366f1",
    height: 128,
    barWidth: 2,
    barGap: 1,
    barRadius: 2,
    plugins,
  });

  // 再生位置をアトムに同期
  useEffect(() => {
    if (!wavesurfer) return;
    const unsubscribe = wavesurfer.on("audioprocess", (time: number) => {
      setPlaybackTime(time);
    });
    return () => unsubscribe();
  }, [wavesurfer, setPlaybackTime]);

  // 再生状態をアトムに同期
  useEffect(() => {
    setIsPlaying(isPlaying);
  }, [isPlaying, setIsPlaying]);

  // コードリージョンを描画
  const renderChordRegions = useCallback(() => {
    if (!wavesurfer) return;
    regionsPlugin.clearRegions();

    chords.forEach((chord, index) => {
      regionsPlugin.addRegion({
        start: chord.start_time,
        end: chord.end_time,
        content: chord.chord,
        color: getConfidenceColor(chord.confidence),
        drag: false,
        resize: false,
        id: `chord-${index}`,
      });
    });
  }, [wavesurfer, chords, regionsPlugin]);

  return {
    containerRef,
    wavesurfer,
    isPlaying,
    currentTime,
    regionsPlugin,
    renderChordRegions,
  };
}
```

### 9.2 クロマグラム表示

バックエンドがクロマグラムデータ（12 × N の 2D 配列）を返す場合、フロントエンドで Canvas ベースのヒートマップを描画する。

```typescript
// src/components/audio/ChromagramHeatmap.tsx の設計概要

/**
 * Canvas ベースの 12 ピッチクラスヒートマップ
 *
 * Props:
 *   - chromagramData: number[][] (12行 × N列)
 *   - duration: number
 *   - currentTime: number
 *   - pitchLabels: string[] (["C", "C#", "D", ...])
 *
 * 描画方式:
 *   - <canvas> に直接ピクセル描画（パフォーマンス重視）
 *   - カラーマップ: viridis 風（低=暗い紫 → 高=明るい黄）
 *   - 再生位置に縦カーソル線を重ね描画
 *   - requestAnimationFrame でカーソルのみ再描画
 */
```

---

## 10. リアルタイム通信

### 10.1 SSE（Server-Sent Events）による進捗通知

**選定理由:**
- 単方向通信（サーバー → クライアント）で十分
- Vercel / Cloudflare Workers 等のサーバーレス環境でも動作
- ブラウザ標準の `EventSource` API で自動再接続

**データフロー:**
```
FastAPI (WebSocket /ws/progress/{job_id})
  ↓ WebSocket
Next.js BFF (Route Handler /api/status/{job_id})
  ↓ SSE 変換
ブラウザ (EventSource)
```

### 10.2 クライアント側フック

```typescript
// src/hooks/useAnalysisProgress.ts

import { useState, useEffect, useCallback } from "react";

interface ProgressData {
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;      // 0-100
  current_step: string;  // "beat_tracking", "chord_recognition", etc.
  eta_seconds?: number;
  partial_result?: unknown;
  error?: string;
}

export function useAnalysisProgress(jobId: string | null) {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!jobId) return;

    const eventSource = new EventSource(`/api/status/${jobId}`);
    setIsConnected(true);

    eventSource.onmessage = (event) => {
      const data: ProgressData = JSON.parse(event.data);
      setProgress(data);

      if (data.status === "completed" || data.status === "failed") {
        eventSource.close();
        setIsConnected(false);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
      // EventSource は自動再接続するが、3回失敗で手動クローズ
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [jobId]);

  return { progress, isConnected };
}
```

### 10.3 進捗ステージ定義

```typescript
// 解析パイプラインのステージ
export const ANALYSIS_STAGES = [
  { id: "upload",              label: "音声アップロード",     weight: 5  },
  { id: "vocal_separation",    label: "ボーカル分離",        weight: 25 },
  { id: "beat_tracking",       label: "ビート検出",          weight: 10 },
  { id: "key_detection",       label: "キー検出",            weight: 5  },
  { id: "chord_recognition",   label: "コード認識",          weight: 25 },
  { id: "lyrics_transcription",label: "歌詞文字起こし",      weight: 20 },
  { id: "llm_correction",      label: "LLM 補正",           weight: 10 },
] as const;
```

---

## 11. テスト戦略

### 11.1 テスト構成

| レイヤー | ツール | 対象 | カバレッジ目標 |
|---------|-------|------|-------------|
| ユニット | Vitest | lib/, utils, atoms, stores | 80% |
| コンポーネント | Vitest + Testing Library | components/ | 70% |
| 統合 | Vitest + MSW | hooks/, API 呼び出し | 60% |
| E2E | Playwright | 主要ユーザーフロー | 主要パス |

### 11.2 テストファイル構成

```
tests/
├── unit/
│   ├── lib/
│   │   ├── music-theory.test.ts
│   │   ├── llm/
│   │   │   ├── claude.test.ts       # API 呼び出しのモック
│   │   │   ├── prompts.test.ts      # プロンプト生成
│   │   │   └── schemas.test.ts      # スキーマバリデーション
│   │   └── api-client.test.ts
│   └── stores/
│       ├── app-store.test.ts
│       └── atoms/
│           ├── playback-atoms.test.ts
│           └── editor-atoms.test.ts
│
├── component/
│   ├── AudioUploader.test.tsx
│   ├── ChordEditor.test.tsx
│   ├── ChordTimeline.test.tsx
│   ├── LyricsSync.test.tsx
│   ├── ProgressTracker.test.tsx
│   └── WaveformViewer.test.tsx
│
├── integration/
│   ├── analyze-flow.test.ts         # アップロード → 解析 → 結果表示
│   ├── llm-correction.test.ts       # LLM 補正フロー
│   └── mocks/
│       └── handlers.ts              # MSW リクエストハンドラー
│
└── e2e/
    ├── upload-and-analyze.spec.ts   # ファイルアップロード → 解析完了
    ├── chord-editing.spec.ts        # コード手動修正フロー
    └── export.spec.ts               # エクスポート機能
```

### 11.3 MSW（Mock Service Worker）によるAPI モック

```typescript
// tests/integration/mocks/handlers.ts

import { http, HttpResponse } from "msw";

export const handlers = [
  // 解析開始
  http.post("/api/analyze", () => {
    return HttpResponse.json({ job_id: "test-job-123", status: "queued" });
  }),

  // 解析結果
  http.get("/api/results/:jobId", () => {
    return HttpResponse.json({
      metadata: { key: "C", scale: "major", bpm: 120 },
      chords: [
        { chord: "C", start_time: 0, end_time: 2, confidence: 0.95 },
        { chord: "Am", start_time: 2, end_time: 4, confidence: 0.88 },
      ],
      lyrics: [],
    });
  }),

  // LLM 補正
  http.post("/api/llm/correct", () => {
    return HttpResponse.json({
      corrections: [],
      overall_progression_quality: 0.92,
    });
  }),
];
```

---

## 12. デプロイ・インフラ

### 12.1 デプロイ構成

```
┌─────────────────────────────────────────┐
│              Vercel (推奨)               │
│                                         │
│  Next.js 16 App                         │
│  ├── Static Pages (Edge CDN)            │
│  ├── Route Handlers (Serverless)        │
│  └── SSE Streams (Fluid Compute)        │
│                                         │
│  環境変数:                               │
│  - BACKEND_API_URL                      │
│  - ANTHROPIC_API_KEY                    │
│  - GEMINI_API_KEY                       │
└─────────────┬───────────────────────────┘
              │ HTTPS
              ↓
┌─────────────────────────────────────────┐
│  FastAPI Backend (Phase 2)              │
│  Railway / Fly.io / AWS ECS            │
│                                         │
│  - REST API                             │
│  - WebSocket (進捗通知)                  │
│  - Celery Workers                       │
│  - Redis                                │
│  - PostgreSQL                           │
└─────────────────────────────────────────┘
```

### 12.2 Vercel 設定

```typescript
// next.config.ts

import type { NextConfig } from "next";

const config: NextConfig = {
  // Cache Components を有効化
  cacheComponents: true,

  // 画像最適化
  images: {
    formats: ["image/avif", "image/webp"],
  },

  // 環境変数のバリデーション
  env: {
    BACKEND_API_URL: process.env.BACKEND_API_URL,
  },

  // SSE のタイムアウト延長（解析は数分かかる場合あり）
  serverExternalPackages: ["@anthropic-ai/sdk"],
};

export default config;
```

### 12.3 代替デプロイ先

Vercel 以外の選択肢:

| プラットフォーム | 利点 | 注意点 |
|---------------|------|--------|
| Cloudflare Pages | Edge 実行、低レイテンシ | Node.js ランタイム制限あり |
| Railway | フルスタック一括デプロイ | Vercel ほどの Edge 最適化なし |
| AWS Amplify | AWS エコシステム統合 | 設定がやや複雑 |
| セルフホスト（Docker） | 完全制御 | 運用コスト |

---

## 13. 実装スケジュール

### Week 1-2: 基盤構築

| # | タスク | 成果物 |
|---|-------|--------|
| 1 | Next.js 16 プロジェクト初期化 | `package.json`, `next.config.ts`, `tsconfig.json` |
| 2 | Tailwind CSS v4 + shadcn/ui セットアップ | `app.css`, UI コンポーネント |
| 3 | Biome（Lint + Format）設定 | `biome.json` |
| 4 | 型定義作成 | `src/types/*.ts`（Phase 2 API に合わせる） |
| 5 | API クライアント + BFF Route Handlers | `src/lib/api-client.ts`, `src/app/api/` |
| 6 | 状態管理セットアップ | Zustand ストア + Jotai アトム |
| 7 | レイアウトコンポーネント | Header, Footer, ThemeToggle |

### Week 3-4: コア UI

| # | タスク | 成果物 |
|---|-------|--------|
| 8 | AudioUploader コンポーネント | ドラッグ&ドロップ + バリデーション |
| 9 | ProgressTracker + SSE 連携 | リアルタイム進捗表示 |
| 10 | WaveformViewer（WaveSurfer.js） | 波形 + コードリージョン + ビートマーカー |
| 11 | PlaybackControls | 再生/停止/シーク |
| 12 | AnalysisMetrics | Key/BPM/ビート数 表示 |
| 13 | 解析ページ統合 | `/analyze` ページ完成 |

### Week 5-6: LLM 補正 + コード編集

| # | タスク | 成果物 |
|---|-------|--------|
| 14 | LLM プロンプト設計 + スキーマ定義 | `src/lib/llm/prompts.ts`, `schemas.ts` |
| 15 | Claude API 統合 | `src/lib/llm/claude.ts` |
| 16 | Gemini API 統合（フォールバック） | `src/lib/llm/gemini.ts` |
| 17 | LLM 補正 Route Handler | `/api/llm/correct`, `/api/llm/structure` |
| 18 | ChordTimeline + ChordEditor | コード表示 + 手動修正 UI |
| 19 | ChordSuggestions（LLM 提案 UI） | 補正候補の承認/却下 |
| 20 | StructureMap | 楽曲構造マップ |

### Week 7: 歌詞 + エクスポート

| # | タスク | 成果物 |
|---|-------|--------|
| 21 | LyricsSync | 歌詞同期スクロール |
| 22 | LyricsChordOverlay | 歌詞上コードオーバーレイ |
| 23 | ExportDialog | 各種フォーマットエクスポート |
| 24 | 結果ページ統合 | `/result/[id]` ページ完成 |

### Week 8: テスト + 仕上げ

| # | タスク | 成果物 |
|---|-------|--------|
| 25 | ユニットテスト | lib/, stores/ のテスト |
| 26 | コンポーネントテスト | 主要コンポーネントのテスト |
| 27 | E2E テスト | アップロード → 結果表示フロー |
| 28 | レスポンシブ対応 | モバイルブレークポイント調整 |
| 29 | パフォーマンス最適化 | Lighthouse スコア改善 |
| 30 | デプロイ + 動作確認 | Vercel 本番デプロイ |

---

## 14. 環境変数

```env
# =========================
# Syynamon Frontend (.env.local)
# =========================

# --- バックエンド接続 ---
BACKEND_API_URL=http://localhost:8000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# --- LLM API ---
ANTHROPIC_API_KEY=sk-ant-...
GEMINI_API_KEY=AIza...

# --- LLM 設定 ---
LLM_PRIMARY_PROVIDER=claude               # "claude" | "gemini"
LLM_CLAUDE_MODEL=claude-sonnet-4-5-20250929
LLM_GEMINI_MODEL=gemini-2.5-pro
LLM_CORRECTION_TIMEOUT_MS=30000

# --- 機能フラグ ---
NEXT_PUBLIC_ENABLE_LLM_CORRECTION=true
NEXT_PUBLIC_ENABLE_STRUCTURE_DETECTION=true
NEXT_PUBLIC_MAX_AUDIO_DURATION_SEC=600
NEXT_PUBLIC_MAX_FILE_SIZE_MB=50
```

---

## 付録 A: 型定義一覧

```typescript
// src/types/analysis.ts

export interface AnalysisMetadata {
  filename: string;
  duration_seconds: number;
  sample_rate: number;
  key: string;
  scale: "major" | "minor";
  bpm: number;
  time_signature: string;
}

export interface AnalysisResult {
  id: string;
  status: "queued" | "processing" | "completed" | "failed";
  created_at: string;
  metadata: AnalysisMetadata;
  chords: ChordSegment[];
  beats: number[];
  downbeats: number[];
  lyrics?: LyricSegment[];
  structure?: StructureSegment[];
  confidence: ConfidenceInfo;
}

export interface ConfidenceInfo {
  overall: number;
  chord_accuracy: number;
  beat_accuracy: number;
  key_confidence: number;
}

export interface StructureSegment {
  label: string;
  section_number: number;
  start_time: number;
  end_time: number;
  chord_pattern?: string;
  confidence: number;
}
```

```typescript
// src/types/chord.ts

export interface ChordSegment {
  chord: string;
  start_time: number;
  end_time: number;
  confidence: number;
  beat_position?: number;
  roman_numeral?: string;
}

export interface LLMCorrection {
  position: number;
  original_chord: string;
  suggested_chord: string;
  confidence: number;
  reasoning: string;
  music_theory_rule: string;
  alternatives?: string[];
  applied: boolean;  // ユーザーが適用したか
}
```

```typescript
// src/types/lyrics.ts

export interface WordSegment {
  word: string;
  start_time: number;
  end_time: number;
  confidence: number;
}

export interface LyricSegment {
  text: string;
  start_time: number;
  end_time: number;
  confidence: number;
  language: string;
  words: WordSegment[];
}

export interface TranscriptionResult {
  segments: LyricSegment[];
  language: string;
  language_probability: number;
  duration: number;
  text: string;
}
```

```typescript
// src/types/api.ts

/** POST /api/analyze リクエスト */
export interface AnalyzeRequest {
  file: File;
  options?: {
    chord_types?: string[];
    confidence_threshold?: number;
    enable_lyrics?: boolean;
    lyrics_language?: "auto" | "ja" | "en";
    enable_llm_correction?: boolean;
    llm_provider?: "claude" | "gemini";
  };
}

/** POST /api/analyze レスポンス */
export interface AnalyzeResponse {
  job_id: string;
  status: "queued";
}

/** SSE 進捗イベント */
export interface ProgressEvent {
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  current_step: string;
  eta_seconds?: number;
  error?: string;
}

/** POST /api/llm/correct リクエスト */
export interface LLMCorrectionRequest {
  chords: ChordSegment[];
  metadata: AnalysisMetadata;
  provider?: "claude" | "gemini";
}

/** POST /api/llm/correct レスポンス */
export interface LLMCorrectionResponse {
  enharmonic?: {
    key: string;
    corrections: Array<{
      position: number;
      original: string;
      corrected: string;
      reason: string;
    }>;
  };
  correction: {
    analysis_summary: string;
    corrections: LLMCorrection[];
    overall_progression_quality: number;
  };
  provider_used?: string;
}
```

---

## 付録 B: LLM プロンプト全文

```typescript
// src/lib/llm/prompts.ts

export const ENHARMONIC_PROMPT = `
あなたは音楽理論の専門家です。
検出されたコード進行の異名同音（エンハーモニック）表記を、
指定されたキーに基づいて最も自然な表記に正規化してください。

ルール:
1. フラット系キー（F, Bb, Eb, Ab, Db, Gb, およびその平行調マイナー）→ フラット表記を優先
   例: C# → Db, G# → Ab, D# → Eb, A# → Bb, F# → Gb
2. シャープ系キー（G, D, A, E, B, F#, およびその平行調マイナー）→ シャープ表記を優先
   例: Db → C#, Ab → G#, Eb → D#, Bb → A#, Gb → F#
3. C メジャー / A マイナーはフラットとシャープの両方が自然
4. ダイアトニックコードは必ずそのキーの音階表記に従う
5. セカンダリードミナント等のノンダイアトニックコードは、解決先のコードの表記に合わせる
6. "N"（無音）は変更しない

各変更について、なぜその表記が適切かの理由を添えてください。
`;

export const CHORD_CORRECTION_PROMPT = `
あなたは音楽理論の専門家であり、コード認識AIの出力を検証・修正する役割です。
機械学習モデルが音声から検出したコード進行を分析し、音楽理論的に不自然な箇所を特定して修正案を提示してください。

分析ルール:
1. ダイアトニック優先: 検出されたコードがキーのダイアトニックコードから大きく外れている場合、
   検出ミスの可能性を検討する（特に確信度が低い場合）
2. 一般的な進行パターン: I-V-vi-IV, ii-V-I, I-vi-IV-V 等の頻出パターンに近い箇所は、
   パターンに合致するコードを候補に含める
3. セカンダリードミナント: V/V, V/vi 等の二次ドミナントは正当な非ダイアトニックコード
4. 借用和音: 同主調からの借用（♭VII, iv 等）も正当
5. 経過和音: 短い duration のコードは経過的に捉える
6. 確信度考慮: 元の検出確信度が高いコードは変更に慎重に。低確信度ほど修正候補の優先度を上げる
7. 前後の文脈: 隣接するコードとの関係（ドミナントモーション、平行移動等）を考慮
8. テンションコード: add9, 7th 等のテンションは基本コードへの単純化ミスの場合と、
   テンションの過検出の場合の両方を検討

修正を提案する際は:
- 元のコードの確信度が 0.5 未満の場合のみ積極的に修正
- 確信度 0.5 以上は「提案」にとどめる
- 各修正に音楽理論的根拠を明記
- 代替候補があれば複数提示
`;

export const STRUCTURE_PROMPT = `
あなたは楽曲構造分析の専門家です。
コード進行のパターンと繰り返しから、楽曲のセクション構造を推定してください。

分析手法:
1. コードパターンの繰り返し検出: 同じコード進行パターンが繰り返される箇所を特定
2. パターン変化点の特定: コード進行が大きく変わる箇所をセクション境界候補とする
3. 典型的な楽曲構造の適用:
   - ポップス: Intro - Verse - Pre-Chorus - Chorus - Verse - Chorus - Bridge - Chorus - Outro
   - ロック: Intro - Verse - Chorus - Verse - Chorus - Solo - Chorus - Outro
   - J-POP: Intro - A メロ(Verse) - B メロ(Pre-Chorus) - サビ(Chorus) の繰り返し
4. イントロ・アウトロの推定:
   - 冒頭の N（無音）や単純なコード繰り返し → Intro
   - 終末のフェードアウトや N → Outro
5. ブリッジの推定: Verse/Chorus とは異なるコード進行が1回だけ出現 → Bridge
6. セクション長: 4小節 or 8小節単位が一般的（BPM と拍子から計算）

各セクションには:
- セクションラベル（Intro, Verse, Chorus, Bridge, etc.）
- 通し番号（Verse 1, Verse 2, etc.）
- 代表的コードパターン
- 確信度スコア

最後に楽曲形式の要約（例: "Verse-Chorus 形式", "AABA 形式"）を付けてください。
`;
```

---

## 付録 C: パッケージ依存関係

```json
{
  "dependencies": {
    "next": "^16.0.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "typescript": "^5.7.0",

    "@anthropic-ai/sdk": "^0.40.0",
    "@google/generative-ai": "^0.25.0",

    "wavesurfer.js": "^7.12.0",
    "@wavesurfer/react": "^1.0.12",

    "zustand": "^5.0.0",
    "jotai": "^2.10.0",
    "@tanstack/react-query": "^5.60.0",

    "zod": "^3.24.0",
    "react-hook-form": "^7.54.0",
    "@hookform/resolvers": "^3.9.0",
    "ky": "^1.7.0",

    "lucide-react": "^0.460.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.6.0",

    "class-variance-authority": "^0.7.0",
    "@radix-ui/react-dialog": "^1.1.0",
    "@radix-ui/react-dropdown-menu": "^2.1.0",
    "@radix-ui/react-slider": "^1.2.0",
    "@radix-ui/react-tabs": "^1.1.0",
    "@radix-ui/react-tooltip": "^1.1.0"
  },
  "devDependencies": {
    "@biomejs/biome": "^1.9.0",
    "@tailwindcss/vite": "^4.0.0",
    "tailwindcss": "^4.0.0",
    "vitest": "^2.1.0",
    "@testing-library/react": "^16.1.0",
    "@testing-library/jest-dom": "^6.6.0",
    "msw": "^2.6.0",
    "@playwright/test": "^1.49.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@types/node": "^22.0.0"
  }
}
```
