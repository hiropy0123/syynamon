/** 解析ジョブ管理フック */

"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/stores/app-store";
import { submitAnalysis, fetchResults } from "@/lib/api-client";
import type { AnalysisResult } from "@/types/analysis";

export function useAudioAnalysis() {
  const router = useRouter();
  const { analysisSettings, setCurrentJobId } = useAppStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 解析を開始 */
  const startAnalysis = useCallback(
    async (file: File) => {
      setIsSubmitting(true);
      setError(null);

      try {
        const response = await submitAnalysis(file, {
          chord_types: analysisSettings.chordTypes,
          confidence_threshold: analysisSettings.confidenceThreshold,
          enable_lyrics: analysisSettings.enableLyrics,
          lyrics_language: analysisSettings.lyricsLanguage,
          enable_llm_correction: analysisSettings.enableLLMCorrection,
          llm_provider: analysisSettings.llmProvider,
        });

        setCurrentJobId(response.job_id);
        return response.job_id;
      } catch (err) {
        const message = err instanceof Error ? err.message : "解析に失敗しました";
        setError(message);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [analysisSettings, setCurrentJobId]
  );

  /** 結果を取得して結果ページに遷移 */
  const loadResults = useCallback(
    async (jobId: string): Promise<AnalysisResult | null> => {
      try {
        const result = await fetchResults(jobId);
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : "結果取得に失敗しました";
        setError(message);
        return null;
      }
    },
    []
  );

  /** 結果ページに遷移 */
  const navigateToResult = useCallback(
    (jobId: string) => {
      router.push(`/result/${jobId}`);
    },
    [router]
  );

  return {
    startAnalysis,
    loadResults,
    navigateToResult,
    isSubmitting,
    error,
  };
}
