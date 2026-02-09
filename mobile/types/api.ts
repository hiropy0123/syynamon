/** ジョブ作成レスポンス（POST /api/analyze） */
export interface JobCreatedResponse {
  id: string;
  status: "queued";
}

/** 進捗情報 */
export interface ProgressInfo {
  step: string;
  step_number: number;
  total_steps: number;
  percent: number;
  message: string;
}

/** ジョブステータスレスポンス（GET /api/status/{job_id}） */
export interface JobStatusResponse {
  id: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress: ProgressInfo | null;
  created_at: string;
  updated_at: string;
  error_message: string | null;
}

/** 解析リクエストオプション */
export interface AnalyzeOptions {
  enable_lyrics: boolean;
  lyrics_language: "auto" | "ja" | "en";
  use_vocal_separation: boolean;
  enable_llm_correction: boolean;
  confidence_threshold: number;
}
