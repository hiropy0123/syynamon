# Syynamon UI リデザイン デザインスペック — "Studio Console"

- **日付**: 2026-07-06
- **対象**: `frontend/`(Next.js 16 / Tailwind CSS 4)全画面。デザイントークンは Phase 4 モバイル(`mobile/` Expo)でも流用可能な形で定義する
- **ステータス**: 策定済み(ユーザーレビュー待ち)

## 1. 背景と目的

現状の UI は Next.js テンプレート由来の indigo(`#6366f1`)+ zinc/slate グレーの汎用的な見た目で、
「洗練されたかっこいい」印象に欠ける。具体的な問題:

- プライマリカラーが Tailwind デフォルトの indigo で、ブランド性がない
- `rounded-xl` の多用・淡いパステル背景(`bg-green-100` 等)で、プロツールではなく汎用 Web アプリに見える
- コンポーネントごとに `zinc` / `slate` / `indigo` の直書きが混在し、トークンが統一されていない
- ライトモード基準の設計で、音楽制作ツールとしての没入感がない

本リデザインは **機能・情報設計・ルーティングを変えず、視覚言語のみを刷新する**。

## 2. デザインコンセプト: "Studio Console"

Logic Pro / Ableton Live 系のプロオーディオツール美学。**アプリを「Web サイト」ではなく「楽器・計測器」として見せる。**

1. **ダークファースト** — 漆黒ベースが既定。波形・コード・構造マップなどのデータビジュアルが主役として発光する
2. **単一アクセント "シナモンアンバー"** — Syynamon(= cinnamon)のブランドフックとして、アクセントはアンバー 1 色に絞る。indigo は全廃
3. **モノスペース数値** — BPM・時間・確信度・キー・コードネームはすべて等幅フォント + tabular-nums。計測器としての精密さを出す
4. **罫線による構造** — 影やグラデーションではなく、1px ヘアライン罫線と背景の明度差でレイヤーを表現する
5. **抑制されたモーション** — 120–180ms ease-out。バウンス・大きなスケール変化・過剰なグローは使わない

## 3. デザイントークン

### 3.1 カラー(ダーク = 既定テーマ)

| トークン | 値 | 用途 |
|---|---|---|
| `--bg-base` | `#09090B` | ページ背景 |
| `--bg-surface` | `#101013` | パネル・セクション背景 |
| `--bg-raised` | `#17171C` | カード・チップ・入力欄 |
| `--bg-overlay` | `#1E1E24` | モーダル・ドロップダウン |
| `--border-hairline` | `#26262E` | 標準罫線(1px) |
| `--border-strong` | `#3A3A44` | 強調罫線・入力フォーカス前 |
| `--text-primary` | `#EDEDF0` | 見出し・本文 |
| `--text-secondary` | `#9B9BA6` | 補足テキスト |
| `--text-muted` | `#5D5D68` | 無効・プレースホルダ |
| `--accent` | `#F59527` | シナモンアンバー。CTA・アクティブ状態・再生ヘッド |
| `--accent-hover` | `#FFAF4D` | ホバー |
| `--accent-subtle` | `rgba(245, 149, 39, 0.12)` | アクセント面(選択背景など) |
| `--accent-foreground` | `#1A1206` | アクセント上のテキスト(ほぼ黒) |
| `--destructive` | `#F26D6D` | エラー |

**ライトテーマ**(ThemeToggle で切替可能な補助テーマ):

| トークン | 値 |
|---|---|
| `--bg-base` | `#FAFAF8` |
| `--bg-surface` | `#FFFFFF` |
| `--bg-raised` | `#F4F4F2` |
| `--bg-overlay` | `#FFFFFF` |
| `--border-hairline` | `#E4E4E1` |
| `--border-strong` | `#C9C9C4` |
| `--text-primary` | `#141416` |
| `--text-secondary` | `#5F5F66` |
| `--text-muted` | `#9A9AA1` |
| `--accent` | `#B45309`(白文字で AA 4.5:1 を満たす暗いアンバー) |
| `--accent-hover` | `#92400E` |
| `--accent-subtle` | `rgba(180, 83, 9, 0.10)` |
| `--accent-foreground` | `#FFFFFF` |
| `--destructive` | `#DC4A4A` |

### 3.2 データカラー(テーマ共通・ダーク背景基準で調整)

**確信度**(現 `#22c55e` / `#eab308` / `#ef4444` を置換):

| トークン | 値 | 意味 |
|---|---|---|
| `--confidence-high` | `#3DD68C` | ≥ 0.7 |
| `--confidence-medium` | `#F5C543` | 0.4–0.7 |
| `--confidence-low` | `#F26D6D` | < 0.4 |

波形リージョン用の面色は各色の 16% 透過(`rgba(61,214,140,0.16)` 等)。

**その他のデータカラー**:

| トークン | 値 | 用途 |
|---|---|---|
| `--nondiatonic` | `#B18CFF` | ノンダイアトニックコードのローマ数字表示(確信度の黄色と同一チップ内で衝突しないよう専用色) |

**楽曲構造セクション**:

| トークン | 値 | セクション |
|---|---|---|
| `--section-intro` | `#6E6E78` | Intro / Outro |
| `--section-verse` | `#5B8DEF` | Verse |
| `--section-prechorus` | `#8B7CF6` | Pre-Chorus |
| `--section-chorus` | `#EC5F8A` | Chorus |
| `--section-bridge` | `#2DD4BF` | Bridge |
| `--section-solo` | `#34D399` | Solo / Interlude |

※ Bridge を現 amber から teal に変更(アクセントのアンバーと衝突するため)。

### 3.3 タイポグラフィ

フォントは既存の Geist Sans / Geist Mono を継続。**使い分けルールを新設**:

| 役割 | フォント | スタイル |
|---|---|---|
| 見出し・本文・ボタン | Geist Sans | 通常 |
| ヒーロー見出し | Geist Sans | 48–64px / font-semibold / tracking-tight |
| **数値データ**(BPM・時間・%・ファイルサイズ) | **Geist Mono** | **tabular-nums 必須** |
| **コードネーム・ローマ数字**(Am7, ♭VII) | **Geist Mono** | semibold |
| **マイクロラベル**(KEY / BPM / CONF / DURATION) | Geist Mono | 11px / uppercase / letter-spacing 0.08em / `--text-muted` |

### 3.4 形状・エレベーション

| トークン | 値 | 用途 |
|---|---|---|
| `--radius-sm` | `4px` | チップ・バッジ・小ボタン |
| `--radius-md` | `6px` | ボタン・入力欄 |
| `--radius-lg` | `8px` | カード・パネル |
| `--radius-xl` | `12px` | モーダル |

- エレベーションは **背景の段差**(`base → surface → raised → overlay`)+ 1px ヘアラインで表現。box-shadow によるエレベーションは使わない(モーダルの背面 `rgba(0,0,0,0.6)` オーバーレイのみ例外)
- フォーカスは `focus-visible` に `--accent` の 2px リング

### 3.5 モーション

- 標準トランジション: `150ms ease-out`(色・背景・ボーダー)
- 再生ヘッド・アクティブコード追従: トランジションなし(即時)
- アクティブコードチップ: `--accent` ボーダー + `--accent-subtle` 背景(パルスなどの常時アニメーションは使わない)
- `prefers-reduced-motion: reduce` で装飾アニメーション(ランディングの背景波形など)を停止

### 3.6 トークンの実装形態(Web + モバイル共通化)

1. **`frontend/src/styles/tokens.ts`** — 上記全トークンを TypeScript 定数として定義(single source of truth)。Phase 4 で `mobile/constants/` にそのままコピー/import できるプレーンなオブジェクト
2. **`frontend/src/app/globals.css`** — `tokens.ts` と同値を CSS 変数 + Tailwind `@theme inline` にマッピング。テーマ切替は `html[data-theme="light"]` セレクタで上書き(現在の `prefers-color-scheme` メディアクエリは廃止し、既定をダークに)
3. **wavesurfer.js 等の JS から参照する色**は `tokens.ts` から import(現在の `#cbd5e1` 等の直書きを置換)

## 4. 画面別スペック

### 4.1 共通レイアウト(Header / Footer)

- **Header**: `--bg-base` の 85% 透過 + backdrop-blur、下辺ヘアライン。ロゴは `SYYNAMON` ワードマーク(Geist Sans semibold / tracking-wide)+ アンバーの波形グリフ(インライン SVG、lucide の Music アイコンは廃止)。ナビは 13px、アクティブページに `--accent` の 2px 下線インジケータ
- **Footer**: ヘアライン上辺のみ。`--text-muted` の 12px

### 4.2 ランディング(`/`)

- ヒーロー: 中央配置を維持。背景に低透明度(8–12%)の静的な波形風装飾(インライン SVG。JS 不要)
- 見出し「Syynamon」は `--text-primary`、サブコピーに `--accent` のマイクロラベル `AI-POWERED CHORD ANALYZER`
- CTA ボタン: `--accent` 背景 + `--accent-foreground` テキスト、`--radius-md`。ホバーで `--accent-hover`
- 特徴カード 3 枚: `--bg-surface` + ヘアライン。アイコンは `--accent`。カード上部に `01 / 02 / 03` のモノスペース番号を付けて「モジュール」感を出す

### 4.3 解析ページ(`/analyze`)

- **AudioUploader**: ドロップゾーンは `--bg-surface` + 破線ヘアライン。dragover で `--accent` ボーダー + `--accent-subtle` 背景。中央にモノスペースで `MP3 / WAV — MAX 50MB`
- **解析設定パネル**: `--bg-surface` のラック風パネル。コードタイプ選択はチップ(選択時 `--accent-subtle` 背景 + `--accent` ボーダー + `--accent` テキスト。ベタ塗りにしない)。スライダーのトラック/サムとトグルのオン状態は `--accent`(`accent-color` プロパティ + カスタムスタイル)
- **ファイル情報カード**: `--bg-raised`、ファイルサイズはモノスペース

### 4.4 ProgressTracker(解析中)

- 全体プログレスバー: 高さ 3px、`--bg-raised` トラックに `--accent` フィル。%表示はモノスペース
- ステージリスト: チャンネルストリップ風の縦リスト。各行にステージ名 + 状態アイコン。完了 = `--confidence-high` チェック、実行中 = `--accent` スピナー、待機 = `--text-muted`、エラー = `--destructive`
- 接続状態(WebSocket)は `LIVE` のマイクロラベル + 緑ドットで表現

### 4.5 結果ページ(`/result/[id]`)— 本リデザインの主役

コンテナは `max-w-6xl` に拡げ、スタジオ画面としての密度を出す。

- **AnalysisMetrics**: `KEY` `BPM` `DURATION` `CONFIDENCE` の 4 スタットタイル。マイクロラベル + モノスペース大数値(24–28px)。`--bg-surface` + ヘアライン
- **WaveformViewer**: `--bg-surface` パネル。wavesurfer 設定を置換 —
  `waveColor: #3A3A44` / `progressColor: --accent` / `cursorColor: --accent-hover` /
  hover ライン `--accent`、ラベル背景 `--bg-overlay`。確信度リージョンは §3.2 の 16% 透過面。タイムライン目盛は `--text-muted`
- **ChordTimeline**: チップは `--bg-raised` + ヘアライン、`--radius-sm`。コードネームはモノスペース semibold 15px。確信度はパステル背景をやめ、**チップ下辺の 2px カラーバー**(確信度色)で表現し、%数値は 10px モノスペース。アクティブチップは `--accent` ボーダー + `--accent-subtle` 背景。ノンダイアトニックはローマ数字を `--nondiatonic` で表示(現行のオレンジリングは廃止)
- **StructureMap**: セクションブロックは §3.2 の色をベタ塗りせず、**色付き左ボーダー(3px)+ 同色 14% 透過背景 + 同色テキスト**に統一。Tailwind パレット直書き(`bg-pink-200` 等)を全廃
- **タブ切替**(Chords / Lyrics / Sync / Structure): 下線式タブ。アクティブに `--accent` 2px 下線
- **ChordEditor / ChordSuggestions / ExportDialog**: `--bg-overlay` + `--radius-xl`。提案の適用ボタンは `--accent`

### 4.6 History(`/history`・将来画面)

本スペックのトークン・パターン(スタットタイル、ヘアラインリスト)をそのまま適用する。個別設計は不要。

## 5. 実装方針

1. **トークン層の構築**(`tokens.ts` + `globals.css` 書き換え、テーマ切替を `data-theme` 方式に変更)
2. **共通プリミティブの整備**: `components/ui/` に Button / Panel / StatTile / Chip / MicroLabel 程度の小さなプリミティブを追加(shadcn 導入はしない。既存の cva + tailwind-merge を活用)
3. **画面単位の置換**: Header/Footer → ランディング → analyze → ProgressTracker → result 配下の順。コンポーネント内の `zinc-*` / `slate-*` / `indigo-*` / パステル直書きをセマンティッククラス(`bg-surface`, `border-hairline` 等)へ全置換
4. **JS 内カラーの置換**: WaveformViewer・`getConfidenceRegionColor` 等を `tokens.ts` 参照に変更

### 検証

- 既存テスト(vitest + testing-library)がグリーンであること
- Playwright で全ページのスクリーンショットを撮り、ライト/ダーク両テーマで目視確認
- コントラスト: 本文 AA(4.5:1)、マイクロラベル・muted は大きめサイズ or AA-large を確保。`--accent-foreground` on `--accent` は AA を満たす

## 6. スコープ外(非目標)

- 機能追加・情報設計変更・ルーティング変更
- shadcn/ui 等の UI ライブラリ導入
- `mobile/`(Expo)の画面実装(トークン定義の流用可能性のみ担保)
- ランディングのリッチな 3D / canvas アニメーション
