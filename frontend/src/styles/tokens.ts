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
