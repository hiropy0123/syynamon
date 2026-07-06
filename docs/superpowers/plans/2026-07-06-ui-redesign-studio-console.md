# Syynamon UI リデザイン "Studio Console" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `frontend/` の全画面を、スペック(`docs/superpowers/specs/2026-07-06-ui-redesign-design.md`)で定義した Pro Studio Dark 美学「Studio Console」に刷新する。機能・情報設計は変えない。

**Architecture:** デザイントークンを `src/styles/tokens.ts`(TS 定数 = single source of truth)と `globals.css`(CSS 変数 + Tailwind `@theme inline`)の2層で定義し、全コンポーネントの色指定をセマンティックユーティリティ(`bg-surface`, `text-ink`, `border-hairline` 等)に置換する。テーマは `html[data-theme]` 属性で切替(既定 = ダーク)。JS から参照する色(wavesurfer 等)は `tokens.ts` を import する。

**Tech Stack:** Next.js 16 / React 19 / Tailwind CSS 4(`@theme inline`)/ cva + tailwind-merge / vitest 4 + @testing-library/react(新規セットアップ)/ Playwright(スクリーンショット検証)

## Global Constraints

- 作業ディレクトリはすべて `frontend/`。コマンドは `frontend/` で実行する
- 新規 runtime 依存の追加禁止。devDependencies の追加は `jsdom` と `@vitejs/plugin-react` のみ
- コンポーネント内で Tailwind パレット直書き(`zinc-*` `slate-*` `indigo-*` `violet-*` `green-*` `yellow-*` `red-*` `pink-*` `blue-*` `amber-*` `orange-*`)禁止。全色はセマンティックトークン経由。データ色(確信度・セクション)を JS で使う場合は `tokens.ts` から import
- `dark:` バリアント使用禁止(テーマは CSS 変数が吸収する)
- 数値データ(BPM・時間・%・ファイルサイズ)とコードネーム・ローマ数字は `font-mono tabular-nums`
- 角丸: チップ/バッジ `rounded-sm`(4px)、ボタン/入力 `rounded-md`(6px)、カード/パネル `rounded-lg`(8px)、モーダル `rounded-xl`(12px)
- box-shadow によるエレベーション禁止(モーダル背面の黒オーバーレイのみ例外)。奥行きは背景段差 + `border-hairline`
- トランジションは `transition-colors duration-150`(再生ヘッド・アクティブコード追従はトランジションなし)
- コメント・docstring は日本語。Conventional Commits(feat:/refactor:/test:/docs:)
- 機能・ルーティング・コンポーネント API(props)の変更禁止(内部実装とスタイルのみ変更)
- 各タスク完了時に `npm run build` がグリーンであること

---

### Task 1: デザイントークン定義 + vitest セットアップ

**Files:**
- Create: `frontend/src/styles/tokens.ts`
- Create: `frontend/vitest.config.ts`
- Create: `frontend/tests/setup.ts`
- Create: `frontend/tests/unit/tokens.test.ts`
- Modify: `frontend/package.json`(scripts に test 追加)

**Interfaces:**
- Produces: `darkTheme` / `lightTheme`(`Record<CSS変数名, 色値>` の const オブジェクト)、`dataColors`(確信度・セクション・ノンダイアトニック色)、`hexToRgba(hex: string, alpha: number): string` — 以降の全タスクが import する

- [ ] **Step 1: devDeps をインストールし test スクリプトを追加**

```bash
cd frontend
npm install -D jsdom @vitejs/plugin-react
```

`frontend/package.json` の `scripts` に追加:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 2: vitest 設定とセットアップファイルを作成**

`frontend/vitest.config.ts`:

```ts
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/unit/**/*.test.ts", "tests/component/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
```

`frontend/tests/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 3: 失敗するテストを書く**

`frontend/tests/unit/tokens.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  darkTheme,
  lightTheme,
  dataColors,
  hexToRgba,
} from "@/styles/tokens";

describe("デザイントークン", () => {
  it("ダーク/ライトのキー集合が一致する", () => {
    expect(Object.keys(lightTheme).sort()).toEqual(
      Object.keys(darkTheme).sort(),
    );
  });

  it("テーマ色は hex または rgba 形式である", () => {
    const pattern = /^(#[0-9A-F]{6}|rgba\(\d+, \d+, \d+, 0\.\d+\))$/;
    for (const value of [
      ...Object.values(darkTheme),
      ...Object.values(lightTheme),
      ...Object.values(dataColors),
    ]) {
      expect(value).toMatch(pattern);
    }
  });

  it("アクセントはシナモンアンバーである", () => {
    expect(darkTheme["--accent"]).toBe("#F59527");
    expect(lightTheme["--accent"]).toBe("#B45309");
  });

  it("hexToRgba が rgba 文字列を返す", () => {
    expect(hexToRgba("#3DD68C", 0.16)).toBe("rgba(61, 214, 140, 0.16)");
  });
});
```

- [ ] **Step 4: テストが失敗することを確認**

Run: `npm run test`
Expected: FAIL — `Cannot find module '@/styles/tokens'`

- [ ] **Step 5: tokens.ts を実装**

`frontend/src/styles/tokens.ts`:

```ts
/**
 * "Studio Console" デザイントークン(single source of truth)。
 *
 * globals.css の CSS 変数と同値を保つこと(tests/unit/theme-css.test.ts で検証)。
 * Phase 4 モバイル(Expo)ではこのファイルをそのままコピーして利用する。
 * 仕様: docs/superpowers/specs/2026-07-06-ui-redesign-design.md §3
 */

/** ダークテーマ(既定) */
export const darkTheme = {
  "--bg-base": "#09090B",
  "--bg-surface": "#101013",
  "--bg-raised": "#17171C",
  "--bg-overlay": "#1E1E24",
  "--border-hairline": "#26262E",
  "--border-strong": "#3A3A44",
  "--text-primary": "#EDEDF0",
  "--text-secondary": "#9B9BA6",
  "--text-muted": "#5D5D68",
  "--accent": "#F59527",
  "--accent-hover": "#FFAF4D",
  "--accent-subtle": "rgba(245, 149, 39, 0.12)",
  "--accent-foreground": "#1A1206",
  "--destructive": "#F26D6D",
} as const;

/** ライトテーマ(ThemeToggle で切替可能な補助テーマ) */
export const lightTheme = {
  "--bg-base": "#FAFAF8",
  "--bg-surface": "#FFFFFF",
  "--bg-raised": "#F4F4F2",
  "--bg-overlay": "#FFFFFF",
  "--border-hairline": "#E4E4E1",
  "--border-strong": "#C9C9C4",
  "--text-primary": "#141416",
  "--text-secondary": "#5F5F66",
  "--text-muted": "#9A9AA1",
  "--accent": "#B45309",
  "--accent-hover": "#92400E",
  "--accent-subtle": "rgba(180, 83, 9, 0.10)",
  "--accent-foreground": "#FFFFFF",
  "--destructive": "#DC4A4A",
} as const;

/** データカラー(テーマ共通・ダーク背景基準で調整) */
export const dataColors = {
  "--confidence-high": "#3DD68C",
  "--confidence-medium": "#F5C543",
  "--confidence-low": "#F26D6D",
  "--nondiatonic": "#B18CFF",
  "--section-intro": "#6E6E78",
  "--section-verse": "#5B8DEF",
  "--section-prechorus": "#8B7CF6",
  "--section-chorus": "#EC5F8A",
  "--section-bridge": "#2DD4BF",
  "--section-solo": "#34D399",
} as const;

/** 波形リージョン等の面色に使う透過率 */
export const REGION_ALPHA = 0.16;

/** #RRGGBB を rgba() 文字列に変換する */
export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
```

- [ ] **Step 6: テストが通ることを確認**

Run: `npm run test`
Expected: PASS(4 tests)

- [ ] **Step 7: コミット**

```bash
git add frontend/src/styles/tokens.ts frontend/vitest.config.ts frontend/tests/setup.ts frontend/tests/unit/tokens.test.ts frontend/package.json frontend/package-lock.json
git commit -m "feat(frontend): Studio Console デザイントークン定義 + vitest セットアップ"
```

---

### Task 2: globals.css 書き換えとテーマ切替の data-theme 化

**Files:**
- Modify: `frontend/src/app/globals.css`(全面書き換え)
- Modify: `frontend/src/app/layout.tsx:29-33`
- Modify: `frontend/src/components/layout/ThemeToggle.tsx:31-56`
- Create: `frontend/tests/unit/theme-css.test.ts`

**Interfaces:**
- Consumes: Task 1 の `darkTheme` / `lightTheme` / `dataColors`
- Produces: Tailwind セマンティックユーティリティ — `bg-canvas` `bg-surface` `bg-raised` `bg-overlay` / `border-hairline` `border-strong` / `text-ink` `text-ink-secondary` `text-ink-muted` / `bg-accent` `text-accent` `border-accent` `bg-accent-subtle` `text-accent-ink` `hover:bg-accent-hover` / `text-destructive` `bg-destructive` / `text-confidence-high` `-medium` `-low` / `text-nondiatonic` / `bg-section-*`。以降の全タスクがこれらのクラス名を使う

- [ ] **Step 1: 失敗するテストを書く(tokens.ts ↔ globals.css の整合性)**

`frontend/tests/unit/theme-css.test.ts`:

```ts
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { darkTheme, lightTheme, dataColors } from "@/styles/tokens";

const css = readFileSync(
  path.resolve(__dirname, "../../src/app/globals.css"),
  "utf-8",
);

describe("globals.css と tokens.ts の整合性", () => {
  it("ダークテーマの全トークンが CSS に定義されている", () => {
    for (const [name, value] of Object.entries(darkTheme)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("ライトテーマの全トークンが CSS に定義されている", () => {
    for (const [name, value] of Object.entries(lightTheme)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("データカラーの全トークンが CSS に定義されている", () => {
    for (const [name, value] of Object.entries(dataColors)) {
      expect(css).toContain(`${name}: ${value};`);
    }
  });

  it("旧 prefers-color-scheme メディアクエリが撤去されている", () => {
    expect(css).not.toContain("prefers-color-scheme: dark");
  });
});
```

- [ ] **Step 2: テストが失敗することを確認**

Run: `npm run test`
Expected: FAIL — `expected css to contain '--bg-base: #09090B;'`

- [ ] **Step 3: globals.css を全面書き換え**

`frontend/src/app/globals.css` を以下の内容に置換:

```css
@import "tailwindcss";

/* ============================================================
   Studio Console テーマ
   値は src/styles/tokens.ts と同値を保つこと(theme-css.test.ts で検証)
   ============================================================ */

/* ダーク = 既定テーマ */
:root {
  color-scheme: dark;

  --bg-base: #09090B;
  --bg-surface: #101013;
  --bg-raised: #17171C;
  --bg-overlay: #1E1E24;
  --border-hairline: #26262E;
  --border-strong: #3A3A44;
  --text-primary: #EDEDF0;
  --text-secondary: #9B9BA6;
  --text-muted: #5D5D68;
  --accent: #F59527;
  --accent-hover: #FFAF4D;
  --accent-subtle: rgba(245, 149, 39, 0.12);
  --accent-foreground: #1A1206;
  --destructive: #F26D6D;

  /* データカラー(テーマ共通) */
  --confidence-high: #3DD68C;
  --confidence-medium: #F5C543;
  --confidence-low: #F26D6D;
  --nondiatonic: #B18CFF;
  --section-intro: #6E6E78;
  --section-verse: #5B8DEF;
  --section-prechorus: #8B7CF6;
  --section-chorus: #EC5F8A;
  --section-bridge: #2DD4BF;
  --section-solo: #34D399;
}

/* ライト = 補助テーマ */
[data-theme="light"] {
  color-scheme: light;

  --bg-base: #FAFAF8;
  --bg-surface: #FFFFFF;
  --bg-raised: #F4F4F2;
  --bg-overlay: #FFFFFF;
  --border-hairline: #E4E4E1;
  --border-strong: #C9C9C4;
  --text-primary: #141416;
  --text-secondary: #5F5F66;
  --text-muted: #9A9AA1;
  --accent: #B45309;
  --accent-hover: #92400E;
  --accent-subtle: rgba(180, 83, 9, 0.10);
  --accent-foreground: #FFFFFF;
  --destructive: #DC4A4A;
}

@theme inline {
  /* 背景レイヤー */
  --color-canvas: var(--bg-base);
  --color-surface: var(--bg-surface);
  --color-raised: var(--bg-raised);
  --color-overlay: var(--bg-overlay);

  /* 罫線 */
  --color-hairline: var(--border-hairline);
  --color-strong: var(--border-strong);

  /* テキスト */
  --color-ink: var(--text-primary);
  --color-ink-secondary: var(--text-secondary);
  --color-ink-muted: var(--text-muted);

  /* アクセント(シナモンアンバー) */
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-subtle: var(--accent-subtle);
  --color-accent-ink: var(--accent-foreground);

  --color-destructive: var(--destructive);

  /* データカラー */
  --color-confidence-high: var(--confidence-high);
  --color-confidence-medium: var(--confidence-medium);
  --color-confidence-low: var(--confidence-low);
  --color-nondiatonic: var(--nondiatonic);
  --color-section-intro: var(--section-intro);
  --color-section-verse: var(--section-verse);
  --color-section-prechorus: var(--section-prechorus);
  --color-section-chorus: var(--section-chorus);
  --color-section-bridge: var(--section-bridge);
  --color-section-solo: var(--section-solo);

  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

body {
  background: var(--bg-base);
  color: var(--text-primary);
  font-family: var(--font-sans), sans-serif;
}

/* フォーカスリングはアクセント統一 */
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* レンジ入力はアクセント色 */
input[type="range"] {
  accent-color: var(--accent);
}
```

- [ ] **Step 4: layout.tsx にダーク既定の data-theme を設定**

`frontend/src/app/layout.tsx` の `<html lang="ja">` を変更:

```tsx
    <html lang="ja" data-theme="dark" suppressHydrationWarning>
```

(`suppressHydrationWarning` は ThemeToggle がクライアントで `data-theme` を書き換えるため)

- [ ] **Step 5: ThemeToggle を data-theme 切替に変更**

`frontend/src/components/layout/ThemeToggle.tsx` の 2 つの `useEffect`(31-56行)を以下に置換:

```tsx
  /** DOM に data-theme 属性を適用(既定はダーク) */
  useEffect(() => {
    const root = document.documentElement;

    if (theme === "system") {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      root.dataset.theme = prefersDark ? "dark" : "light";
    } else {
      root.dataset.theme = theme;
    }
  }, [theme]);

  /** system テーマ時の OS 設定変更を監視 */
  useEffect(() => {
    if (theme !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      document.documentElement.dataset.theme = e.matches ? "dark" : "light";
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, [theme]);
```

同ファイルのボタン className(65-69行)を置換:

```tsx
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md p-2 text-sm transition-colors duration-150",
        "text-ink-secondary hover:bg-raised hover:text-ink"
      )}
```

- [ ] **Step 6: テストとビルドを確認**

Run: `npm run test`
Expected: PASS(theme-css 4 tests + tokens 4 tests)

Run: `npm run build`
Expected: ビルド成功(この時点で旧クラス `bg-primary` 等は未定義になり見た目は壊れるが、ビルドは通る。以降のタスクで置換していく)

- [ ] **Step 7: コミット**

```bash
git add frontend/src/app/globals.css frontend/src/app/layout.tsx frontend/src/components/layout/ThemeToggle.tsx frontend/tests/unit/theme-css.test.ts
git commit -m "feat(frontend): globals.css を Studio Console トークンに刷新、テーマを data-theme 方式に変更"
```

---

### Task 3: UI プリミティブ(MicroLabel / StatTile / Button)

**Files:**
- Create: `frontend/src/components/ui/MicroLabel.tsx`
- Create: `frontend/src/components/ui/StatTile.tsx`
- Create: `frontend/src/components/ui/Button.tsx`
- Test: `frontend/tests/component/ui-primitives.test.tsx`

**Interfaces:**
- Consumes: Task 2 のセマンティックユーティリティ、`cn`(`@/lib/utils`)
- Produces:
  - `MicroLabel({ children, className? })` — 大文字モノスペースのマイクロラベル
  - `StatTile({ label: string, value: string | number, sublabel?: string })` — スタットタイル
  - `Button({ variant?: "primary" | "outline" | "ghost", size?: "sm" | "md" | "lg", ...button props })` — cva ベースのボタン

- [ ] **Step 1: 失敗するテストを書く**

`frontend/tests/component/ui-primitives.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/Button";
import { MicroLabel } from "@/components/ui/MicroLabel";
import { StatTile } from "@/components/ui/StatTile";

describe("UI プリミティブ", () => {
  it("MicroLabel がモノスペース大文字で描画される", () => {
    render(<MicroLabel>Key</MicroLabel>);
    const el = screen.getByText("Key");
    expect(el.className).toContain("font-mono");
    expect(el.className).toContain("uppercase");
  });

  it("StatTile がラベルと値を表示する", () => {
    render(<StatTile label="BPM" value={128} sublabel="4/4" />);
    expect(screen.getByText("BPM")).toBeInTheDocument();
    expect(screen.getByText("128")).toBeInTheDocument();
    expect(screen.getByText("4/4")).toBeInTheDocument();
  });

  it("Button の primary バリアントがアクセント背景を持つ", () => {
    render(<Button>解析</Button>);
    expect(screen.getByRole("button").className).toContain("bg-accent");
  });

  it("Button の variant/size が切り替わる", () => {
    render(
      <Button variant="outline" size="sm">
        補正
      </Button>,
    );
    const el = screen.getByRole("button");
    expect(el.className).toContain("border-hairline");
    expect(el.className).toContain("h-8");
  });
});
```

- [ ] **Step 2: テストが失敗することを確認**

Run: `npm run test`
Expected: FAIL — `Cannot find module '@/components/ui/MicroLabel'`

- [ ] **Step 3: プリミティブを実装**

`frontend/src/components/ui/MicroLabel.tsx`:

```tsx
import { cn } from "@/lib/utils";

interface MicroLabelProps {
  children: React.ReactNode;
  className?: string;
}

/** 計測器風の大文字マイクロラベル(KEY / BPM / CONF など) */
export function MicroLabel({ children, className }: MicroLabelProps) {
  return (
    <span
      className={cn(
        "font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted",
        className
      )}
    >
      {children}
    </span>
  );
}
```

`frontend/src/components/ui/StatTile.tsx`:

```tsx
import { cn } from "@/lib/utils";
import { MicroLabel } from "./MicroLabel";

interface StatTileProps {
  label: string;
  value: string | number;
  sublabel?: string;
  className?: string;
}

/** マイクロラベル + モノスペース大数値のスタットタイル */
export function StatTile({ label, value, sublabel, className }: StatTileProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-hairline bg-surface p-4",
        className
      )}
    >
      <MicroLabel>{label}</MicroLabel>
      <p className="mt-1 truncate font-mono text-2xl font-semibold tabular-nums text-ink">
        {value}
      </p>
      {sublabel && (
        <p className="mt-0.5 font-mono text-xs text-ink-muted">{sublabel}</p>
      )}
    </div>
  );
}
```

`frontend/src/components/ui/Button.tsx`:

```tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium",
    "transition-colors duration-150",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-ink hover:bg-accent-hover",
        outline: "border border-hairline text-ink hover:bg-raised",
        ghost: "text-ink-secondary hover:bg-raised hover:text-ink",
      },
      size: {
        sm: "h-8 px-3",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

/** Studio Console 標準ボタン */
export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
```

- [ ] **Step 4: テストが通ることを確認**

Run: `npm run test`
Expected: PASS(全 12 tests)

- [ ] **Step 5: コミット**

```bash
git add frontend/src/components/ui/ frontend/tests/component/ui-primitives.test.tsx
git commit -m "feat(frontend): UI プリミティブ MicroLabel / StatTile / Button を追加"
```

---

### Task 4: 確信度ヘルパーのトークン化(lib/utils.ts)

**Files:**
- Modify: `frontend/src/lib/utils.ts:23-36`
- Test: `frontend/tests/unit/confidence.test.ts`

**Interfaces:**
- Consumes: Task 1 の `dataColors` / `hexToRgba` / `REGION_ALPHA`
- Produces:
  - `getConfidenceColor(confidence: number): string` — セマンティッククラス名(`text-confidence-high` 等)を返す(シグネチャ不変)
  - `getConfidenceRegionColor(confidence: number): string` — 16% 透過 rgba を返す(シグネチャ不変)
  - `getConfidenceHex(confidence: number): string` — **新規**。データ色の hex を返す(ChordTimeline の確信度バーが使用)

- [ ] **Step 1: 失敗するテストを書く**

`frontend/tests/unit/confidence.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  getConfidenceColor,
  getConfidenceHex,
  getConfidenceRegionColor,
} from "@/lib/utils";

describe("確信度ヘルパー", () => {
  it("しきい値でセマンティッククラスを返す", () => {
    expect(getConfidenceColor(0.9)).toBe("text-confidence-high");
    expect(getConfidenceColor(0.7)).toBe("text-confidence-high");
    expect(getConfidenceColor(0.5)).toBe("text-confidence-medium");
    expect(getConfidenceColor(0.3)).toBe("text-confidence-low");
  });

  it("確信度 hex を返す", () => {
    expect(getConfidenceHex(0.9)).toBe("#3DD68C");
    expect(getConfidenceHex(0.5)).toBe("#F5C543");
    expect(getConfidenceHex(0.1)).toBe("#F26D6D");
  });

  it("波形リージョン色は 16% 透過 rgba", () => {
    expect(getConfidenceRegionColor(0.9)).toBe("rgba(61, 214, 140, 0.16)");
    expect(getConfidenceRegionColor(0.1)).toBe("rgba(242, 109, 109, 0.16)");
  });
});
```

- [ ] **Step 2: テストが失敗することを確認**

Run: `npm run test`
Expected: FAIL — `getConfidenceColor(0.9)` が旧値 `"text-green-600 dark:text-green-400"` を返す

- [ ] **Step 3: utils.ts のヘルパーを置換**

`frontend/src/lib/utils.ts` の `getConfidenceColor` と `getConfidenceRegionColor`(23-36行)を以下に置換し、import を追加:

```ts
import { dataColors, hexToRgba, REGION_ALPHA } from "@/styles/tokens";
```

```ts
/** 確信度に応じたセマンティックテキストクラスを返す */
export function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.7) return "text-confidence-high";
  if (confidence >= 0.4) return "text-confidence-medium";
  return "text-confidence-low";
}

/** 確信度に応じたデータ色 hex を返す */
export function getConfidenceHex(confidence: number): string {
  if (confidence >= 0.7) return dataColors["--confidence-high"];
  if (confidence >= 0.4) return dataColors["--confidence-medium"];
  return dataColors["--confidence-low"];
}

/** 確信度に応じた背景色(WaveSurfer リージョン用、16% 透過) */
export function getConfidenceRegionColor(confidence: number): string {
  return hexToRgba(getConfidenceHex(confidence), REGION_ALPHA);
}
```

- [ ] **Step 4: テストが通ることを確認**

Run: `npm run test`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add frontend/src/lib/utils.ts frontend/tests/unit/confidence.test.ts
git commit -m "refactor(frontend): 確信度ヘルパーをデザイントークン参照に置換"
```

---

### Task 5: Header / Footer

**Files:**
- Modify: `frontend/src/components/layout/Header.tsx`(全面書き換え)
- Modify: `frontend/src/components/layout/Footer.tsx`(全面書き換え)

**Interfaces:**
- Consumes: Task 2 のセマンティックユーティリティ
- Produces: なし(リーフコンポーネント)

- [ ] **Step 1: Header を書き換え**

`frontend/src/components/layout/Header.tsx` を以下に置換(`usePathname` によるアクティブ表示のためクライアントコンポーネント化):

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/analyze", label: "Analyze" },
  { href: "/history", label: "History" },
] as const;

/** アンバーの波形グリフロゴ */
function LogoGlyph() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="text-accent"
    >
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <line x1="3" y1="7" x2="3" y2="13" />
        <line x1="7" y1="4" x2="7" y2="16" />
        <line x1="11" y1="8" x2="11" y2="12" />
        <line x1="15" y1="5" x2="15" y2="15" />
        <line x1="19" y1="9" x2="19" y2="11" />
      </g>
    </svg>
  );
}

/** アプリヘッダー - ロゴ、ナビゲーション、テーマ切替 */
export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* ロゴ */}
        <Link href="/" className="flex items-center gap-2.5">
          <LogoGlyph />
          <span className="text-[15px] font-semibold tracking-[0.14em] text-ink">
            SYYNAMON
          </span>
        </Link>

        {/* ナビゲーション */}
        <nav className="flex h-14 items-center gap-1">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex h-14 items-center border-b-2 px-3 text-[13px] font-medium transition-colors duration-150",
                  isActive
                    ? "border-accent text-ink"
                    : "border-transparent text-ink-secondary hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}

          <div className="ml-2 border-l border-hairline pl-2">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Footer を書き換え**

`frontend/src/components/layout/Footer.tsx` を以下に置換:

```tsx
/** アプリフッター */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-hairline">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-1 px-4 py-6 sm:px-6 lg:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          Syynamon — AI Chord Analyzer
        </p>
        <p className="text-xs text-ink-muted">
          &copy; {year} Syynamon. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
```

- [ ] **Step 3: ビルドとテストを確認**

Run: `npm run build && npm run test`
Expected: 両方成功

- [ ] **Step 4: コミット**

```bash
git add frontend/src/components/layout/Header.tsx frontend/src/components/layout/Footer.tsx
git commit -m "feat(frontend): Header/Footer を Studio Console デザインに刷新"
```

---

### Task 6: ランディングページ

**Files:**
- Modify: `frontend/src/app/page.tsx`(全面書き換え)

**Interfaces:**
- Consumes: Task 2 のセマンティックユーティリティ
- Produces: なし

- [ ] **Step 1: page.tsx を書き換え**

`frontend/src/app/page.tsx` を以下に置換:

```tsx
import Link from "next/link";
import { ArrowRight, AudioLines, Mic2, Sparkles } from "lucide-react";

const features = [
  {
    no: "01",
    icon: AudioLines,
    title: "コード認識",
    body: "essentia HPCP + librosa chroma_cqt のデュアルパイプラインで高精度なコード検出を実現",
  },
  {
    no: "02",
    icon: Mic2,
    title: "歌詞同期",
    body: "Demucs ボーカル分離 + faster-whisper でワードレベルの歌詞タイムスタンプを生成",
  },
  {
    no: "03",
    icon: Sparkles,
    title: "LLM 補正",
    body: "Claude / Gemini API による音楽理論ベースのコード進行補正と楽曲構造推定",
  },
] as const;

/** ヒーロー背景の静的波形装飾(決定的な擬似波形。SSR セーフ) */
function HeroWaveform() {
  const bars = Array.from({ length: 96 }, (_, i) => {
    const h = 16 + 72 * Math.abs(Math.sin(i * 0.35) * Math.sin(i * 0.11) );
    return { x: i * 12.5 + 6, h };
  });

  return (
    <svg
      className="pointer-events-none absolute inset-x-0 top-10 h-56 w-full text-accent opacity-10"
      viewBox="0 0 1200 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {bars.map((bar) => (
        <line
          key={bar.x}
          x1={bar.x}
          x2={bar.x}
          y1={100 - bar.h / 2}
          y2={100 + bar.h / 2}
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** ランディングページ */
export default function HomePage() {
  return (
    <div className="relative overflow-hidden px-4 py-24">
      <HeroWaveform />

      {/* ヒーローセクション */}
      <div className="relative mx-auto max-w-3xl text-center">
        <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.24em] text-accent">
          AI-Powered Chord Analyzer
        </p>
        <h1 className="mb-6 text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
          Syynamon
        </h1>
        <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-ink-secondary">
          音声ファイルからコード進行と歌詞を自動解析。
          <br />
          LLM による音楽理論ベースの補正で高精度な結果を実現。
        </p>

        <Link
          href="/analyze"
          className="inline-flex h-12 items-center gap-2 rounded-md bg-accent px-6 text-base font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-hover"
        >
          解析を始める
          <ArrowRight className="h-5 w-5" />
        </Link>
      </div>

      {/* 特徴セクション */}
      <div className="relative mx-auto mt-24 grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.no}
            className="rounded-lg border border-hairline bg-surface p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <feature.icon className="h-6 w-6 text-accent" />
              <span className="font-mono text-xs text-ink-muted">
                {feature.no}
              </span>
            </div>
            <h3 className="mb-2 text-base font-semibold text-ink">
              {feature.title}
            </h3>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {feature.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: ビルドを確認**

Run: `npm run build`
Expected: 成功

- [ ] **Step 3: コミット**

```bash
git add frontend/src/app/page.tsx
git commit -m "feat(frontend): ランディングページを Studio Console デザインに刷新"
```

---

### Task 7: AudioUploader

**Files:**
- Modify: `frontend/src/components/audio/AudioUploader.tsx`(className のみ変更。ロジック・構造は不変)

**Interfaces:**
- Consumes: Task 2 のセマンティックユーティリティ
- Produces: なし(props 不変)

- [ ] **Step 1: className を置換**

`frontend/src/components/audio/AudioUploader.tsx` の JSX 部分(96行以降)で以下を置換。ロジック(1-95行)は変更しない。

ドロップゾーン(111-120行の `className`):

```tsx
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center",
          "rounded-lg border border-dashed p-8 transition-colors duration-150",
          "border-strong bg-surface hover:border-accent",
          isDragging && "border-accent bg-accent-subtle"
        )}
```

アップロードアイコン(131-138行):

```tsx
        <Upload
          className={cn(
            "mb-3 h-10 w-10 transition-colors duration-150",
            "text-ink-muted group-hover:text-accent",
            isDragging && "text-accent"
          )}
        />
```

案内テキスト(140-147行):

```tsx
        <p className="mb-1 text-sm font-medium text-ink-secondary">
          {isDragging
            ? "ここにドロップしてアップロード"
            : "クリックまたはドラッグ & ドロップ"}
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          MP3 / WAV — MAX {formatFileSize(MAX_FILE_SIZE)}
        </p>
```

エラー表示(151-155行):

```tsx
        <div className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
```

選択済みファイル情報(158-190行のクラス):

```tsx
        <div className="mt-3 flex items-center gap-3 rounded-md border border-hairline bg-raised px-4 py-3">
          <FileAudio className="h-5 w-5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">
              {selectedFile.name}
            </p>
            <p className="font-mono text-xs tabular-nums text-ink-muted">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearSelection();
            }}
            className="rounded-sm p-1 text-ink-muted transition-colors duration-150 hover:bg-overlay hover:text-ink"
            aria-label="選択を解除"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
```

- [ ] **Step 2: ビルドを確認**

Run: `npm run build`
Expected: 成功

- [ ] **Step 3: コミット**

```bash
git add frontend/src/components/audio/AudioUploader.tsx
git commit -m "feat(frontend): AudioUploader を Studio Console デザインに刷新"
```

---

### Task 8: 解析ページ + ProgressTracker

**Files:**
- Modify: `frontend/src/app/analyze/page.tsx`(className と一部 JSX)
- Modify: `frontend/src/components/analysis/ProgressTracker.tsx`(className と LIVE 表示)

**Interfaces:**
- Consumes: Task 2 のユーティリティ、Task 3 の `MicroLabel`
- Produces: なし

- [ ] **Step 1: analyze/page.tsx のスタイルを置換**

対象は `frontend/src/app/analyze/page.tsx`。以下の置換を行う(state・ハンドラは不変):

1. ページ見出し(48-53行): `text-muted-foreground` → `text-ink-secondary`
2. 設定開閉ボタン(62-68行): `text-muted-foreground hover:text-foreground` → `text-ink-secondary hover:text-ink`
3. 設定パネル(71行): `mt-4 p-6 border border-border rounded-xl space-y-4` → `mt-4 space-y-4 rounded-lg border border-hairline bg-surface p-6`
4. コードタイプチップ(87-91行):

```tsx
                        className={`rounded-sm border px-3 py-1.5 text-sm transition-colors duration-150 ${
                          analysisSettings.chordTypes.includes(type)
                            ? "border-accent bg-accent-subtle text-accent"
                            : "border-hairline text-ink-secondary hover:bg-raised"
                        }`}
```

5. 確信度しきい値ラベル(101-103行): 値部分をモノスペースに:

```tsx
                  <label className="text-sm font-medium mb-2 block">
                    確信度しきい値:{" "}
                    <span className="font-mono tabular-nums">
                      {analysisSettings.confidenceThreshold.toFixed(2)}
                    </span>
                  </label>
```

6. トグル 2 箇所(128-132行 / 153-157行): `bg-primary` → `bg-accent`、`bg-muted-foreground/30` → `bg-strong`
7. LLM プロバイダーボタン(180-184行): チップと同じパターン:

```tsx
                          className={`rounded-sm border px-4 py-1.5 text-sm capitalize transition-colors duration-150 ${
                            analysisSettings.llmProvider === provider
                              ? "border-accent bg-accent-subtle text-accent"
                              : "border-hairline text-ink-secondary hover:bg-raised"
                          }`}
```

8. アップロード中表示(196-201行): `text-muted-foreground` → `text-ink-secondary`、`Music` アイコンに `text-accent` を追加
9. エラー表示(203-207行): `bg-destructive/10 text-destructive rounded-lg` → `rounded-md border border-destructive/40 bg-destructive/10 text-destructive`
10. ファイル情報カード(215-223行): `bg-muted rounded-lg` → `rounded-md border border-hairline bg-raised`、`text-primary`(アイコン)→ `text-accent`、サイズ表示 `text-xs text-muted-foreground` → `font-mono text-xs tabular-nums text-ink-muted`

- [ ] **Step 2: ProgressTracker を置換**

対象は `frontend/src/components/analysis/ProgressTracker.tsx`。import に追加:

```tsx
import { MicroLabel } from "@/components/ui/MicroLabel";
```

1. ステータス行(63-74行)を置換(LIVE インジケーター追加、% をモノスペース化):

```tsx
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-3">
            <span className="font-medium text-ink">
              {progress?.status === "completed"
                ? "解析完了"
                : progress?.status === "failed"
                  ? "解析失敗"
                  : "解析中..."}
            </span>
            {isConnected && progress?.status === "processing" && (
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-confidence-high" />
                <MicroLabel>Live</MicroLabel>
              </span>
            )}
          </div>
          <span className="font-mono tabular-nums text-ink-muted">
            {Math.round(progressPercent)}%
          </span>
        </div>
```

2. プログレスバー(76-88行): トラック `h-2 ... bg-zinc-200 dark:bg-zinc-800` → `h-[3px] w-full overflow-hidden rounded-full bg-raised`。フィルの色分岐:

```tsx
              progress?.status === "failed"
                ? "bg-destructive"
                : progress?.status === "completed"
                  ? "bg-confidence-high"
                  : "bg-accent"
```

3. ETA(92行): `text-xs text-zinc-500 dark:text-zinc-500` → `font-mono text-xs tabular-nums text-ink-muted`
4. ステージリスト(99行): `<ul className="space-y-2">` → `<ul className="divide-y divide-hairline rounded-lg border border-hairline bg-surface">`、各 `<li>`(103行): `flex items-center gap-3` → `flex items-center gap-3 px-4 py-2.5`
5. ステータスアイコン(105-116行): completed `text-green-500 dark:text-green-400` → `text-confidence-high`、active `text-violet-500 dark:text-violet-400` → `text-accent`、pending `text-zinc-300 dark:text-zinc-700` → `text-strong`、error `text-red-500 dark:text-red-400` → `text-destructive`
6. ステージラベル(119-133行): completed → `text-ink-muted`、active → `font-medium text-ink`、pending → `text-ink-muted`、error → `font-medium text-destructive`
7. 切断警告(141行): `border-confidence-medium/40 bg-confidence-medium/10 text-confidence-medium` に置換(`rounded-md` 化)
8. エラーメッセージ(149行): `rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive`

- [ ] **Step 3: ビルドとテストを確認**

Run: `npm run build && npm run test`
Expected: 両方成功

- [ ] **Step 4: コミット**

```bash
git add frontend/src/app/analyze/page.tsx frontend/src/components/analysis/ProgressTracker.tsx
git commit -m "feat(frontend): 解析ページと ProgressTracker を Studio Console デザインに刷新"
```

---

### Task 9: AnalysisMetrics(StatTile 化)+ WaveformViewer(トークン連動)

**Files:**
- Modify: `frontend/src/components/analysis/AnalysisMetrics.tsx`(全面書き換え)
- Modify: `frontend/src/components/audio/WaveformViewer.tsx`(色定義とコンテナのみ)

**Interfaces:**
- Consumes: Task 1 の `darkTheme` / `hexToRgba`、Task 3 の `StatTile`
- Produces: なし(props 不変)

- [ ] **Step 1: AnalysisMetrics を StatTile ベースに書き換え**

`frontend/src/components/analysis/AnalysisMetrics.tsx` を以下に置換(props は不変。スペック §4.5 のタイル名は例示であり、既存データ KEY/BPM/BEATS/CHORDS を維持する):

```tsx
import { StatTile } from "@/components/ui/StatTile";
import type { AnalysisMetadata } from "@/types/analysis";

interface AnalysisMetricsProps {
  metadata: AnalysisMetadata;
  chordCount: number;
  beatCount: number;
}

/** 解析結果のメトリクス概要(Key, BPM, ビート数, コード数) */
export function AnalysisMetrics({
  metadata,
  chordCount,
  beatCount,
}: AnalysisMetricsProps) {
  const keyDisplay = `${metadata.key} ${metadata.scale === "major" ? "Major" : "Minor"}`;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatTile
        label="Key"
        value={keyDisplay}
        sublabel={metadata.time_signature}
      />
      <StatTile label="BPM" value={Math.round(metadata.bpm)} />
      <StatTile label="Beats" value={beatCount} />
      <StatTile label="Chords" value={chordCount} />
    </div>
  );
}
```

- [ ] **Step 2: WaveformViewer の色をトークン連動に置換**

`frontend/src/components/audio/WaveformViewer.tsx` の import に追加:

```tsx
import { darkTheme, hexToRgba } from "@/styles/tokens";
```

プラグイン定義(45-60行)の色を置換:

```tsx
      TimelinePlugin.create({
        timeInterval: 1,
        primaryLabelInterval: 5,
        secondaryLabelInterval: 1,
        style: {
          fontSize: "11px",
          color: darkTheme["--text-muted"],
        },
      }),
      HoverPlugin.create({
        lineColor: darkTheme["--accent"],
        lineWidth: 2,
        labelBackground: darkTheme["--bg-overlay"],
        labelColor: darkTheme["--text-primary"],
        labelSize: "12px",
      }),
```

useWavesurfer オプション(64-76行)の色を置換:

```tsx
    waveColor: darkTheme["--border-strong"],
    progressColor: darkTheme["--accent"],
    cursorColor: darkTheme["--accent-hover"],
```

ビートマーカー(153行): `color: "rgba(148, 163, 184, 0.5)"` → `color: hexToRgba(darkTheme["--border-strong"], 0.5)`

コンテナ(173行):

```tsx
      className="relative w-full rounded-lg border border-hairline bg-surface p-4"
```

ローディングオーバーレイ(182-185行):

```tsx
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface/80">
          <div className="flex items-center gap-2 text-sm text-ink-muted">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            Loading waveform...
          </div>
        </div>
```

※ wavesurfer の色は初期化時固定のため、ライトテーマでもダーク用トークン値を使う(ダークグレー波形 + アンバーは白背景でも視認可。スペック §4.5 の許容事項)。

- [ ] **Step 3: ビルドとテストを確認**

Run: `npm run build && npm run test`
Expected: 両方成功

- [ ] **Step 4: コミット**

```bash
git add frontend/src/components/analysis/AnalysisMetrics.tsx frontend/src/components/audio/WaveformViewer.tsx
git commit -m "feat(frontend): AnalysisMetrics を StatTile 化、WaveformViewer をトークン連動に刷新"
```

---

### Task 10: ChordTimeline + StructureMap

**Files:**
- Modify: `frontend/src/components/chord/ChordTimeline.tsx`
- Modify: `frontend/src/components/analysis/StructureMap.tsx`

**Interfaces:**
- Consumes: Task 1 の `dataColors` / `hexToRgba`、Task 4 の `getConfidenceHex` / `getConfidenceColor`
- Produces: なし(props 不変)

- [ ] **Step 1: ChordTimeline のチップを刷新**

`frontend/src/components/chord/ChordTimeline.tsx` の変更:

1. import に `getConfidenceHex` を追加(`@/lib/utils` から):

```tsx
import { getConfidenceColor, getConfidenceHex } from "@/lib/utils";
```

2. `getConfidenceBg` 関数(51-58行)を**削除**(パステル背景を廃止するため)
3. 空状態(60-66行):

```tsx
      <div className="flex items-center justify-center rounded-lg border border-dashed border-hairline px-4 py-8 text-sm text-ink-muted">
        No chord data available
      </div>
```

4. コンテナ(69行): `rounded-lg border border-hairline bg-surface`
5. ヘッダー(71-78行):

```tsx
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          Chord Progression
        </h3>
        <span className="font-mono text-xs text-ink-muted">
          Key: {keyInfo.key} {keyInfo.scale}
        </span>
      </div>
```

6. チップボタン(95-149行)を以下に置換(確信度はチップ下辺の 2px カラーバーで表現):

```tsx
            <button
              key={`${chord.start_time}-${index}`}
              ref={isActive ? activeRef : undefined}
              type="button"
              onClick={() => onChordClick(index)}
              className={cn(
                "relative flex shrink-0 flex-col items-center gap-0.5 overflow-hidden rounded-sm border px-3 pb-2.5 pt-2",
                "transition-colors duration-150",
                isActive
                  ? "border-accent bg-accent-subtle"
                  : "border-hairline bg-raised hover:border-strong",
              )}
              aria-label={`Chord ${chord.chord} at ${chord.start_time.toFixed(1)}s`}
              aria-current={isActive ? "true" : undefined}
            >
              {/* コード名 */}
              <span
                className={cn(
                  "font-mono text-[15px] font-semibold",
                  isActive ? "text-accent" : "text-ink",
                  chord.chord === "N" && "italic text-ink-muted",
                )}
              >
                {chord.chord === "N" ? "N.C." : chord.chord}
              </span>

              {/* ローマ数字 */}
              <span
                className={cn(
                  "font-mono text-[10px]",
                  diatonic ? "text-ink-muted" : "text-nondiatonic",
                )}
              >
                {roman}
              </span>

              {/* 確信度(数値 + 下辺カラーバー) */}
              <span
                className={cn(
                  "font-mono text-[9px] tabular-nums",
                  getConfidenceColor(chord.confidence),
                )}
              >
                {Math.round(chord.confidence * 100)}%
              </span>
              <span
                className="absolute inset-x-0 bottom-0 h-0.5"
                style={{ backgroundColor: getConfidenceHex(chord.confidence) }}
              />
            </button>
```

- [ ] **Step 2: StructureMap のカラーマップをトークン化**

`frontend/src/components/analysis/StructureMap.tsx` の変更:

1. import に追加:

```tsx
import { dataColors, hexToRgba } from "@/styles/tokens";
```

2. `SECTION_COLORS` 定義(15-61行)を以下に置換(クラス組ではなく hex 1 本):

```tsx
/** セクションラベルに基づく配色マップ(hex はデザイントークン) */
const SECTION_COLORS: Record<string, string> = {
  intro: dataColors["--section-intro"],
  outro: dataColors["--section-intro"],
  verse: dataColors["--section-verse"],
  "pre-chorus": dataColors["--section-prechorus"],
  prechorus: dataColors["--section-prechorus"],
  chorus: dataColors["--section-chorus"],
  bridge: dataColors["--section-bridge"],
  solo: dataColors["--section-solo"],
  interlude: dataColors["--section-solo"],
};
```

3. `getSectionColor` の戻り値型を `string` に変更(正規化・部分一致ロジックは維持、デフォルトは `dataColors["--section-intro"]`)
4. セクションブロックの描画(80行以降): 従来の `bg/text/border` クラス適用箇所を、**色付き左ボーダー(3px)+ 14% 透過背景 + 同色テキスト**の style 適用に置換する。パターン:

```tsx
              style={{
                borderLeftWidth: 3,
                borderLeftColor: color,
                backgroundColor: hexToRgba(color, 0.14),
                color,
              }}
```

残余の `zinc-*` 等のクラス(コンテナ・ラベル)は `border-hairline` / `bg-surface` / `text-ink-muted` に置換。ファイル全体を読み、Task 11 のマッピング表を適用すること。

- [ ] **Step 3: ビルドとテストを確認**

Run: `npm run build && npm run test`
Expected: 両方成功

- [ ] **Step 4: コミット**

```bash
git add frontend/src/components/chord/ChordTimeline.tsx frontend/src/components/analysis/StructureMap.tsx
git commit -m "feat(frontend): ChordTimeline / StructureMap をトークン駆動デザインに刷新"
```

---

### Task 11: 結果ページ + 残余コンポーネントの一括トークン置換

**Files:**
- Modify: `frontend/src/app/result/[id]/page.tsx`
- Modify: `frontend/src/components/chord/ChordEditor.tsx`
- Modify: `frontend/src/components/chord/ChordSuggestions.tsx`
- Modify: `frontend/src/components/export/ExportDialog.tsx`
- Modify: `frontend/src/components/lyrics/LyricsSync.tsx`
- Modify: `frontend/src/components/lyrics/LyricsChordOverlay.tsx`
- Modify: `frontend/src/components/audio/PlaybackControls.tsx`

**Interfaces:**
- Consumes: Task 2 のユーティリティ、Task 3 の `Button`
- Produces: なし

**クラスマッピング表(全ファイル共通で機械的に適用):**

| 旧クラス(例) | 新クラス |
|---|---|
| `bg-white` `dark:bg-zinc-900` `dark:bg-slate-900`(カード面) | `bg-surface` |
| `bg-zinc-50` `bg-zinc-100` `bg-muted` `dark:bg-zinc-800`(小要素・ホバー面) | `bg-raised` |
| モーダル・ポップオーバー面 | `bg-overlay` |
| `border-zinc-*` `border-slate-*` `border-border` | `border-hairline` |
| `text-zinc-900` `text-zinc-100` `text-slate-800` `text-foreground` | `text-ink` |
| `text-zinc-600/700` `dark:text-zinc-300/400` `text-muted-foreground`(本文) | `text-ink-secondary` |
| `text-zinc-400/500` `text-slate-400/500`(補足・無効) | `text-ink-muted` |
| indigo/violet 系すべて・`bg-primary` `text-primary`(旧アクセント) | accent 系(`bg-accent text-accent-ink` / `text-accent` / `border-accent` / `bg-accent-subtle`) |
| `hover:opacity-90`(アクセントボタン) | `hover:bg-accent-hover` |
| green 系(成功) | `text-confidence-high` / `bg-confidence-high` |
| yellow/amber 系(警告) | `confidence-medium` 系 |
| red 系・`text-destructive` まわり | `destructive` 系(エラーボックスは `rounded-md border border-destructive/40 bg-destructive/10 text-destructive`) |
| `rounded-xl`(カード) | `rounded-lg` |
| `rounded-lg`(ボタン・入力) | `rounded-md` |
| `rounded-md`(チップ・バッジ) | `rounded-sm` |
| モーダルの角丸 | `rounded-xl`(維持) |
| `shadow-sm` `shadow-md` 等(エレベーション) | 削除(`border border-hairline` に置換) |
| `ring-*` フォーカス以外の装飾リング | 削除 |
| 時間・%・サイズ等の数値表示 | `font-mono tabular-nums` を追加 |

- [ ] **Step 1: result/[id]/page.tsx を置換**

マッピング表適用に加えて、以下は指定どおりに:

1. import に追加: `import { Button } from "@/components/ui/Button";`
2. ローディングスピナー(161行): `text-primary` → `text-accent`
3. ヘッダーのアクションボタン(198-217行)を `Button` に置換:

```tsx
          <Button
            variant="outline"
            onClick={handleLLMCorrection}
            disabled={llmLoading}
          >
            {llmLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            LLM 補正
          </Button>
          <Button onClick={() => setShowExport(true)}>
            <Download className="h-4 w-4" />
            エクスポート
          </Button>
```

4. 「解析完了」サブテキスト(193-195行): `text-sm text-muted-foreground` → `text-sm text-ink-muted`
5. ダイアトニックストリップ(228-231行):

```tsx
      <div className="mt-4 flex items-baseline gap-3 rounded-md border border-hairline bg-raised px-4 py-3 text-sm">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          Diatonic
        </span>
        <span className="font-mono text-ink-secondary">
          {diatonic.join("  ")}
        </span>
      </div>
```

6. タブ(259-274行): コンテナ `border-b border-border` → `border-b border-hairline`。タブボタン:

```tsx
              className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors duration-150 ${
                activeTab === tab.id
                  ? "border-accent text-ink"
                  : "border-transparent text-ink-secondary hover:text-ink"
              }`}
```

7. 楽曲構造タブの行(320-339行): `border-border` → `border-hairline`、時間表示 2 箇所(329・337行)に `font-mono tabular-nums` を追加、`text-muted-foreground` → `text-ink-muted`
8. 「LLM で構造推定」ボタン(345-351行)を `<Button onClick={handleLLMCorrection} disabled={llmLoading} className="mt-4">LLM で構造推定</Button>` に置換

- [ ] **Step 2: 残余 6 コンポーネントにマッピング表を適用**

`ChordEditor.tsx` / `ChordSuggestions.tsx` / `ExportDialog.tsx` / `LyricsSync.tsx` / `LyricsChordOverlay.tsx` / `PlaybackControls.tsx` の各ファイルを読み、マッピング表を全 className に適用する。追加ルール:

- モーダル(ExportDialog)・ポップオーバー(ChordEditor): 面は `bg-overlay border border-hairline rounded-xl`、背面オーバーレイは `bg-black/60` を維持(shadow は削除)
- コードネーム表示(ChordEditor の候補、ChordSuggestions の修正前後、LyricsChordOverlay のコード)は `font-mono` を付与
- 時刻表示(LyricsSync のタイムスタンプ、PlaybackControls の再生時間)は `font-mono tabular-nums`
- ChordSuggestions の「適用」ボタンは `bg-accent text-accent-ink hover:bg-accent-hover`、「却下」は ghost パターン(`text-ink-secondary hover:bg-raised hover:text-ink`)
- 歌詞のアクティブ行/単語ハイライト(LyricsSync)は `text-accent` または `bg-accent-subtle`(indigo 系の置換として)

- [ ] **Step 3: 禁止クラスの残存がないことを機械的に確認**

Run(frontend/ で):

```bash
grep -rnE "(zinc|slate|indigo|violet|green|yellow|amber|orange|pink|blue|red)-[0-9]" src/ ; echo "exit=$?"
```

Expected: マッチなし(`exit=1`)

```bash
grep -rn "dark:" src/ ; echo "exit=$?"
```

Expected: マッチなし(`exit=1`)

```bash
grep -rnE "bg-primary|text-primary|text-muted-foreground|border-border|bg-muted" src/ ; echo "exit=$?"
```

Expected: マッチなし(`exit=1`)

マッチが出た場合はマッピング表で置換して再実行。

- [ ] **Step 4: ビルドとテストを確認**

Run: `npm run build && npm run test`
Expected: 両方成功

- [ ] **Step 5: コミット**

```bash
git add frontend/src/app/result frontend/src/components/chord frontend/src/components/export frontend/src/components/lyrics frontend/src/components/audio/PlaybackControls.tsx
git commit -m "feat(frontend): 結果ページと残余コンポーネントを Studio Console トークンに一括置換"
```

---

### Task 12: ビジュアル検証(Playwright スクリーンショット)

**Files:**
- Create: `frontend/playwright.config.ts`
- Create: `frontend/tests/e2e/visual.spec.ts`

**Interfaces:**
- Consumes: 全タスクの成果(実画面)
- Produces: `frontend/test-results/screenshots/` 配下のスクリーンショット(目視確認用)

- [ ] **Step 1: Playwright 設定を作成**

`frontend/playwright.config.ts`:

```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 1280, height: 900 },
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
```

- [ ] **Step 2: スクリーンショットテストを作成**

`frontend/tests/e2e/visual.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

/**
 * 主要ページのビジュアル確認用スクリーンショットを撮る。
 * 結果ページはバックエンドのジョブが必要なため対象外(手動 QA)。
 */
const pages = [
  { path: "/", name: "landing" },
  { path: "/analyze", name: "analyze" },
] as const;

for (const { path, name } of pages) {
  for (const theme of ["dark", "light"] as const) {
    test(`${name} (${theme})`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(
        (t) => document.documentElement.setAttribute("data-theme", t),
        theme,
      );
      // ダーク既定の確認: 属性が反映されていること
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.screenshot({
        path: `test-results/screenshots/${name}-${theme}.png`,
        fullPage: true,
      });
    });
  }
}
```

- [ ] **Step 3: ブラウザをインストールして実行**

```bash
npx playwright install chromium
npx playwright test
```

Expected: 4 tests PASS、`test-results/screenshots/` に 4 枚の PNG

- [ ] **Step 4: スクリーンショットを目視確認**

4 枚の PNG を開き、以下を確認する:

- ダークが既定で、漆黒背景 + アンバーアクセントになっている
- ライトテーマで文字が読める(コントラスト崩れがない)
- マイクロラベル(`AI-POWERED CHORD ANALYZER`、`MP3 / WAV — MAX 50MB`)がモノスペース大文字で表示されている
- ヘッダーのアクティブナビにアンバー下線が出ている

問題があれば該当タスクのパターンに従って修正する。

- [ ] **Step 5: 最終確認とコミット**

```bash
npm run lint && npm run build && npm run test
git add frontend/playwright.config.ts frontend/tests/e2e/visual.spec.ts
git commit -m "test(frontend): Studio Console ビジュアル検証用 Playwright スクリーンショットを追加"
```

---

## 完了条件

1. `npm run lint` / `npm run build` / `npm run test` がすべてグリーン
2. Task 11 Step 3 の禁止クラス grep が 3 つともマッチなし
3. スクリーンショット 4 枚が Studio Console デザイン(ダーク既定 + シナモンアンバー)になっている
4. 結果ページはバックエンド起動後に手動 QA(`docker compose up` + 音源アップロード)
