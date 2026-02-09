/** バックエンド API クライアント */

import type { AnalyzeResponse, AnalyzeOptions } from "@/types/api";
import type { AnalysisResult, LLMCorrectionResult, StructureDetectionResult } from "@/types/analysis";
import type { ChordSegment } from "@/types/chord";
import type { AnalysisMetadata } from "@/types/analysis";

/** 音声ファイルを解析に送信 */
export async function submitAnalysis(
  file: File,
  options?: AnalyzeOptions
): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append("file", file);
  if (options) {
    formData.append("options", JSON.stringify(options));
  }

  const response = await fetch("/api/analyze", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`解析リクエストに失敗しました: ${response.status}`);
  }

  return response.json();
}

/** 解析結果を取得 */
export async function fetchResults(jobId: string): Promise<AnalysisResult> {
  const response = await fetch(`/api/results/${jobId}`);

  if (!response.ok) {
    throw new Error(`結果の取得に失敗しました: ${response.status}`);
  }

  return response.json();
}

/** LLM コード補正をリクエスト */
export async function requestLLMCorrection(
  chords: ChordSegment[],
  metadata: AnalysisMetadata,
  provider: "claude" | "gemini" = "claude"
): Promise<LLMCorrectionResult> {
  const response = await fetch("/api/llm/correct", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chords, metadata, provider }),
  });

  if (!response.ok) {
    throw new Error(`LLM 補正に失敗しました: ${response.status}`);
  }

  return response.json();
}

/** LLM 楽曲構造推定をリクエスト */
export async function requestStructureDetection(
  chords: ChordSegment[],
  metadata: AnalysisMetadata,
  duration: number
): Promise<StructureDetectionResult> {
  const response = await fetch("/api/llm/structure", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chords, metadata, duration }),
  });

  if (!response.ok) {
    throw new Error(`構造推定に失敗しました: ${response.status}`);
  }

  return response.json();
}
