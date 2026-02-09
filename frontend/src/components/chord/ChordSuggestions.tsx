"use client";

import { useCallback } from "react";
import {
  Check,
  X,
  ArrowRight,
  Sparkles,
  BookOpen,
  CheckCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getConfidenceColor } from "@/lib/utils";
import type { LLMCorrection } from "@/types/chord";

interface ChordSuggestionsProps {
  corrections: LLMCorrection[];
  onApply: (index: number, newChord: string) => void;
  onDismiss: (index: number) => void;
}

export default function ChordSuggestions({
  corrections,
  onApply,
  onDismiss,
}: ChordSuggestionsProps) {
  const pendingCorrections = corrections.filter((c) => !c.applied);

  const handleApplyAll = useCallback(() => {
    pendingCorrections.forEach((correction) => {
      const originalIndex = corrections.indexOf(correction);
      onApply(originalIndex, correction.suggested_chord);
    });
  }, [corrections, pendingCorrections, onApply]);

  if (corrections.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      {/* ヘッダー */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">
            LLM Suggestions
          </h3>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
            {pendingCorrections.length} pending
          </span>
        </div>

        {pendingCorrections.length > 1 && (
          <button
            type="button"
            onClick={handleApplyAll}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              "bg-indigo-600 text-white hover:bg-indigo-700",
              "dark:bg-indigo-500 dark:hover:bg-indigo-600",
            )}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Apply All
          </button>
        )}
      </div>

      {/* 補正候補リスト */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {corrections.map((correction, index) => (
          <div
            key={`correction-${correction.position}-${index}`}
            className={cn(
              "px-4 py-3 transition-colors",
              correction.applied && "bg-green-50/50 dark:bg-green-950/20",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              {/* 左側: 補正内容 */}
              <div className="flex-1">
                {/* 位置 + コード変更 */}
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {correction.position + 1}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-sm font-semibold",
                        "border-slate-200 bg-slate-50 text-slate-600",
                        "dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400",
                        correction.applied && "line-through opacity-60",
                      )}
                    >
                      {correction.original_chord}
                    </span>

                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />

                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-sm font-semibold",
                        correction.applied
                          ? "border-green-300 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
                      )}
                    >
                      {correction.suggested_chord}
                    </span>
                  </div>

                  {/* 確信度バッジ */}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                      getConfidenceColor(correction.confidence),
                    )}
                  >
                    {Math.round(correction.confidence * 100)}%
                  </span>

                  {/* 適用済みバッジ */}
                  {correction.applied && (
                    <span className="flex items-center gap-0.5 rounded-full bg-green-100 px-1.5 py-0.5 text-[10px] font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                      <Check className="h-2.5 w-2.5" />
                      Applied
                    </span>
                  )}
                </div>

                {/* 理由テキスト */}
                <p className="mb-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {correction.reasoning}
                </p>

                {/* 音楽理論ルールタグ */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      "bg-purple-100 text-purple-700",
                      "dark:bg-purple-900/30 dark:text-purple-400",
                    )}
                  >
                    <BookOpen className="h-2.5 w-2.5" />
                    {correction.music_theory_rule}
                  </span>

                  {/* 代替候補バッジ */}
                  {correction.alternatives &&
                    correction.alternatives.length > 0 &&
                    correction.alternatives.map((alt) => (
                      <button
                        key={alt}
                        type="button"
                        onClick={() => onApply(index, alt)}
                        disabled={correction.applied}
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors",
                          "border-slate-200 text-slate-500 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600",
                          "dark:border-slate-600 dark:text-slate-400 dark:hover:border-indigo-600 dark:hover:bg-indigo-950/30 dark:hover:text-indigo-400",
                          "disabled:cursor-not-allowed disabled:opacity-40",
                        )}
                        aria-label={`Apply alternative: ${alt}`}
                      >
                        {alt}
                      </button>
                    ))}
                </div>
              </div>

              {/* 右側: Apply / Dismiss ボタン */}
              {!correction.applied && (
                <div className="flex flex-shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onApply(index, correction.suggested_chord)
                    }
                    className={cn(
                      "rounded-md p-1.5 transition-colors",
                      "bg-indigo-600 text-white hover:bg-indigo-700",
                      "dark:bg-indigo-500 dark:hover:bg-indigo-600",
                    )}
                    aria-label={`Apply suggestion: ${correction.suggested_chord}`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDismiss(index)}
                    className={cn(
                      "rounded-md p-1.5 transition-colors",
                      "border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-600",
                      "dark:border-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300",
                    )}
                    aria-label="Dismiss suggestion"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
