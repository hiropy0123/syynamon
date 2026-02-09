import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSQLiteContext } from "expo-sqlite";
import {
  uploadAndAnalyze,
  fetchJobStatus,
  fetchAnalysisResult,
} from "@/services/api/endpoints";
import { saveAnalysis } from "@/db/queries";
import { useAnalysisStore } from "@/stores/useAnalysisStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import type { AudioFile, AnalysisResult } from "@/types";

/** 解析ジョブの開始〜完了までを管理するフック */
export function useAnalysis() {
  const db = useSQLiteContext();
  const store = useAnalysisStore();
  const settings = useSettingsStore();

  /** ファイルをアップロードして解析開始 */
  const startAnalysis = useCallback(
    async (file: AudioFile) => {
      store.reset();

      try {
        const { id } = await uploadAndAnalyze(
          file.uri,
          file.name,
          {
            enable_lyrics: settings.enableLyrics,
            lyrics_language: settings.lyricsLanguage,
            use_vocal_separation: settings.useVocalSeparation,
            enable_llm_correction: settings.enableLlmCorrection,
            confidence_threshold: settings.confidenceThreshold,
          },
          (percent) => store.setUploadProgress(percent)
        );
        store.setActiveJobId(id);
        return id;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "アップロードに失敗しました";
        store.setError(message);
        return null;
      }
    },
    [db, settings, store]
  );

  /** ジョブ完了後に結果を取得して SQLite に保存 */
  const fetchAndSaveResult = useCallback(
    async (jobId: string): Promise<AnalysisResult | null> => {
      try {
        const result = await fetchAnalysisResult(jobId);
        await saveAnalysis(db, result);
        return result;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "結果の取得に失敗しました";
        store.setError(message);
        return null;
      }
    },
    [db, store]
  );

  return { startAnalysis, fetchAndSaveResult };
}

/** ジョブステータスをポーリングするフック */
export function useJobStatusPolling(jobId: string | null) {
  return useQuery({
    queryKey: ["job-status", jobId],
    queryFn: () => fetchJobStatus(jobId!),
    enabled: !!jobId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return 1000;
      if (data.status === "completed" || data.status === "failed") return false;
      return data.status === "queued" ? 1000 : 3000;
    },
  });
}
