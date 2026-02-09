import { apiClient, uploadClient } from "./client";
import type {
  AnalysisResult,
  AnalyzeOptions,
  JobCreatedResponse,
  JobStatusResponse,
  LyricsResponse,
} from "@/types";

/** 音声ファイルをアップロードし解析を開始する */
export async function uploadAndAnalyze(
  fileUri: string,
  fileName: string,
  options: AnalyzeOptions,
  onProgress?: (percent: number) => void
): Promise<JobCreatedResponse> {
  const formData = new FormData();
  formData.append("file", {
    uri: fileUri,
    type: fileName.endsWith(".wav") ? "audio/wav" : "audio/mpeg",
    name: fileName,
  } as unknown as Blob);
  formData.append("enable_lyrics", String(options.enable_lyrics));
  formData.append("lyrics_language", options.lyrics_language);
  formData.append("use_vocal_separation", String(options.use_vocal_separation));
  formData.append(
    "enable_llm_correction",
    String(options.enable_llm_correction)
  );
  formData.append(
    "confidence_threshold",
    String(options.confidence_threshold)
  );

  const response = await uploadClient.post<JobCreatedResponse>(
    "/api/analyze",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => {
        if (e.total && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      },
    }
  );
  return response.data;
}

/** ジョブステータスを取得する */
export async function fetchJobStatus(
  jobId: string
): Promise<JobStatusResponse> {
  const response = await apiClient.get<JobStatusResponse>(
    `/api/status/${jobId}`
  );
  return response.data;
}

/** 解析結果を取得する */
export async function fetchAnalysisResult(
  jobId: string
): Promise<AnalysisResult> {
  const response = await apiClient.get<AnalysisResult>(
    `/api/results/${jobId}`
  );
  return response.data;
}

/** 歌詞を取得する */
export async function fetchLyrics(jobId: string): Promise<LyricsResponse> {
  const response = await apiClient.get<LyricsResponse>(
    `/api/lyrics/${jobId}`
  );
  return response.data;
}

/** ヘルスチェック */
export async function healthCheck(): Promise<boolean> {
  try {
    await apiClient.get("/health");
    return true;
  } catch {
    return false;
  }
}
