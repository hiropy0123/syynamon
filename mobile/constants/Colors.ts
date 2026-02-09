/** Syynamon カラーパレット */
export const Colors = {
  light: {
    text: "#0f172a",
    textSecondary: "#64748b",
    background: "#ffffff",
    surface: "#f8fafc",
    surfaceAlt: "#f1f5f9",
    border: "#e2e8f0",
    tint: "#6366f1",
    primary: "#6366f1",
    primaryLight: "#a5b4fc",
    accent: "#f43f5e",
    success: "#22c55e",
    warning: "#f59e0b",
    error: "#ef4444",
    tabIconDefault: "#94a3b8",
    tabIconSelected: "#6366f1",
    /** コードタイプ別カラー */
    chord: {
      major: "#3b82f6",
      minor: "#22c55e",
      seventh: "#8b5cf6",
      diminished: "#f59e0b",
      augmented: "#f43f5e",
      suspended: "#06b6d4",
    },
  },
  dark: {
    text: "#f8fafc",
    textSecondary: "#94a3b8",
    background: "#0f172a",
    surface: "#1e293b",
    surfaceAlt: "#334155",
    border: "#334155",
    tint: "#818cf8",
    primary: "#818cf8",
    primaryLight: "#4f46e5",
    accent: "#fb7185",
    success: "#4ade80",
    warning: "#fbbf24",
    error: "#f87171",
    tabIconDefault: "#64748b",
    tabIconSelected: "#818cf8",
    chord: {
      major: "#60a5fa",
      minor: "#4ade80",
      seventh: "#a78bfa",
      diminished: "#fbbf24",
      augmented: "#fb7185",
      suspended: "#22d3ee",
    },
  },
};

export type ColorTheme = (typeof Colors)["light"];

export default Colors;
