/** グローバル状態ストア（Zustand） */

import { create } from "zustand";
import { persist, devtools } from "zustand/middleware";

interface AnalysisSettings {
  chordTypes: string[];
  confidenceThreshold: number;
  enableLyrics: boolean;
  lyricsLanguage: "auto" | "ja" | "en";
  enableLLMCorrection: boolean;
  llmProvider: "claude" | "gemini";
}

interface AppStore {
  /** テーマ */
  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  /** 解析設定（ページ遷移しても保持） */
  analysisSettings: AnalysisSettings;
  updateSettings: (settings: Partial<AnalysisSettings>) => void;

  /** 現在のジョブ */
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
