/** SSE による解析進捗購読フック */

"use client";

import { useState, useEffect } from "react";
import type { ProgressEvent } from "@/types/api";

/** 解析パイプラインのステージ定義 */
export const ANALYSIS_STAGES = [
  { id: "upload", label: "音声アップロード", weight: 5 },
  { id: "vocal_separation", label: "ボーカル分離", weight: 25 },
  { id: "beat_tracking", label: "ビート検出", weight: 10 },
  { id: "key_detection", label: "キー検出", weight: 5 },
  { id: "chord_recognition", label: "コード認識", weight: 25 },
  { id: "lyrics_transcription", label: "歌詞文字起こし", weight: 20 },
  { id: "llm_correction", label: "LLM 補正", weight: 10 },
] as const;

export function useAnalysisProgress(jobId: string | null) {
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!jobId) return;

    const eventSource = new EventSource(`/api/status/${jobId}`);
    setIsConnected(true);

    eventSource.onmessage = (event) => {
      const data: ProgressEvent = JSON.parse(event.data);
      setProgress(data);

      if (data.status === "completed" || data.status === "failed") {
        eventSource.close();
        setIsConnected(false);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [jobId]);

  return { progress, isConnected };
}
