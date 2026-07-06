"use client";

import { useEffect } from "react";
import { CheckCircle2, Circle, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { MicroLabel } from "@/components/ui/MicroLabel";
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
          <div className="flex items-center gap-3">
            <span className="font-medium text-ink">
              {progress?.status === "completed"
                ? "解析完了"
                : progress?.status === "failed"
                  ? "解析失敗"
                  : "解析中..."}
            </span>
            {isConnected && progress?.status === "processing" && (
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-confidence-high" />
                <MicroLabel>Live</MicroLabel>
              </span>
            )}
          </div>
          <span className="font-mono tabular-nums text-ink-muted">
            {Math.round(progressPercent)}%
          </span>
        </div>

        <div className="h-[3px] w-full overflow-hidden rounded-full bg-raised">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500 ease-out",
              progress?.status === "failed"
                ? "bg-destructive"
                : progress?.status === "completed"
                  ? "bg-confidence-high"
                  : "bg-accent"
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* ETA 表示 */}
        {progress?.eta_seconds != null && progress.status === "processing" && (
          <p className="font-mono text-xs tabular-nums text-ink-muted">
            残り約 {Math.ceil(progress.eta_seconds)} 秒
          </p>
        )}
      </div>

      {/* ステージリスト */}
      <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-surface">
        {ANALYSIS_STAGES.map((stage) => {
          const status = getStageStatus(stage.id);
          return (
            <li key={stage.id} className="flex items-center gap-3 px-4 py-2.5">
              {/* ステータスアイコン */}
              {status === "completed" && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-confidence-high" />
              )}
              {status === "active" && (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-accent" />
              )}
              {status === "pending" && (
                <Circle className="h-5 w-5 shrink-0 text-strong" />
              )}
              {status === "error" && (
                <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
              )}

              {/* ステージラベル */}
              <span
                className={cn(
                  "text-sm",
                  status === "completed" && "text-ink-muted",
                  status === "active" && "font-medium text-ink",
                  status === "pending" && "text-ink-muted",
                  status === "error" && "font-medium text-destructive"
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
        <div className="flex items-center gap-2 rounded-md border border-confidence-medium/40 bg-confidence-medium/10 px-3 py-2 text-xs text-confidence-medium">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>サーバーとの接続が切れました。再接続を試みています...</span>
        </div>
      )}

      {/* エラーメッセージ */}
      {progress?.status === "failed" && progress.error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {progress.error}
        </div>
      )}
    </div>
  );
}
