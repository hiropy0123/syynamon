import { create } from "zustand";
import type { ProgressInfo } from "@/types";

interface AnalysisState {
  /** 現在処理中のジョブ ID */
  activeJobId: string | null;
  /** アップロード進捗（0-100） */
  uploadProgress: number;
  /** 解析進捗情報 */
  analysisProgress: ProgressInfo | null;
  /** エラーメッセージ */
  error: string | null;

  setActiveJobId: (id: string | null) => void;
  setUploadProgress: (percent: number) => void;
  setAnalysisProgress: (progress: ProgressInfo | null) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useAnalysisStore = create<AnalysisState>((set) => ({
  activeJobId: null,
  uploadProgress: 0,
  analysisProgress: null,
  error: null,

  setActiveJobId: (id) => set({ activeJobId: id }),
  setUploadProgress: (percent) => set({ uploadProgress: percent }),
  setAnalysisProgress: (progress) => set({ analysisProgress: progress }),
  setError: (error) => set({ error }),
  reset: () =>
    set({
      activeJobId: null,
      uploadProgress: 0,
      analysisProgress: null,
      error: null,
    }),
}));
