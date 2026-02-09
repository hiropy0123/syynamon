/** API リクエスト / レスポンスの型定義 */

import type { ChordSegment, LLMCorrection } from "./chord";
import type { AnalysisMetadata } from "./analysis";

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

/** 解析設定 */
export interface AnalyzeOptions {
  chord_types?: string[];
  confidence_threshold?: number;
  enable_lyrics?: boolean;
  lyrics_language?: "auto" | "ja" | "en";
  enable_llm_correction?: boolean;
  llm_provider?: "claude" | "gemini";
}
