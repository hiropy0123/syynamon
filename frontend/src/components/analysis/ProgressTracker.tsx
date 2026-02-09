"use client";

import { useEffect } from "react";
import { CheckCircle2, Circle, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useAnalysisProgress,
  ANALYSIS_STAGES,
} from "@/hooks/useAnalysisProgress";

interface ProgressTrackerProps {
  jobId: string;
  onComplete: (jobId: string) => void;
  onError: (error: string) => void;
}

/** 解析の進捗をステージごとに表示するトラッカー */
export function ProgressTracker({
  jobId,
  onComplete,
  onError,
}: ProgressTrackerProps) {
  const { progress, isConnected } = useAnalysisProgress(jobId);

  /** 完了/エラー時のコールバック */
  useEffect(() => {
    if (!progress) return;

    if (progress.status === "completed") {
      onComplete(jobId);
    } else if (progress.status === "failed" && progress.error) {
      onError(progress.error);
    }
  }, [progress, jobId, onComplete, onError]);

  /** 各ステージの状態を判定 */
  function getStageStatus(
    stageId: string
  ): "completed" | "active" | "pending" | "error" {
    if (!progress) return "pending";
    if (progress.status === "failed" && progress.current_step === stageId) {
      return "error";
    }

    const currentIndex = ANALYSIS_STAGES.findIndex(
      (s) => s.id === progress.current_step
    );
    const stageIndex = ANALYSIS_STAGES.findIndex((s) => s.id === stageId);

    if (stageIndex < currentIndex) return "completed";
    if (stageIndex === currentIndex) {
      return progress.status === "completed" ? "completed" : "active";
    }
    return "pending";
  }

  const progressPercent = progress?.progress ?? 0;

  return (
    <div className="w-full space-y-6">
      {/* プログレスバー */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            {progress?.status === "completed"
              ? "解析完了"
              : progress?.status === "failed"
                ? "解析失敗"
                : "解析中..."}
          </span>
          <span className="tabular-nums text-zinc-500 dark:text-zinc-500">
            {Math.round(progressPercent)}%
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500 ease-out",
              progress?.status === "failed"
                ? "bg-red-500"
                : progress?.status === "completed"
                  ? "bg-green-500"
                  : "bg-violet-500"
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* ETA 表示 */}
        {progress?.eta_seconds != null && progress.status === "processing" && (
          <p className="text-xs text-zinc-500 dark:text-zinc-500">
            残り約 {Math.ceil(progress.eta_seconds)} 秒
          </p>
        )}
      </div>

      {/* ステージリスト */}
      <ul className="space-y-2">
        {ANALYSIS_STAGES.map((stage) => {
          const status = getStageStatus(stage.id);
          return (
            <li key={stage.id} className="flex items-center gap-3">
              {/* ステータスアイコン */}
              {status === "completed" && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-green-500 dark:text-green-400" />
              )}
              {status === "active" && (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-violet-500 dark:text-violet-400" />
              )}
              {status === "pending" && (
                <Circle className="h-5 w-5 shrink-0 text-zinc-300 dark:text-zinc-700" />
              )}
              {status === "error" && (
                <AlertCircle className="h-5 w-5 shrink-0 text-red-500 dark:text-red-400" />
              )}

              {/* ステージラベル */}
              <span
                className={cn(
                  "text-sm",
                  status === "completed" &&
                    "text-zinc-500 dark:text-zinc-500",
                  status === "active" &&
                    "font-medium text-zinc-900 dark:text-zinc-100",
                  status === "pending" &&
                    "text-zinc-400 dark:text-zinc-600",
                  status === "error" &&
                    "font-medium text-red-600 dark:text-red-400"
                )}
              >
                {stage.label}
              </span>
            </li>
          );
        })}
      </ul>

      {/* 接続状態インジケーター */}
      {!isConnected && progress?.status === "processing" && (
        <div className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs text-yellow-700 dark:border-yellow-900 dark:bg-yellow-950/50 dark:text-yellow-400">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>サーバーとの接続が切れました。再接続を試みています...</span>
        </div>
      )}

      {/* エラーメッセージ */}
      {progress?.status === "failed" && progress.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
          {progress.error}
        </div>
      )}
    </div>
  );
}
