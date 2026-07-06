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
    <div className="rounded-lg border border-hairline bg-surface">
      {/* ヘッダー */}
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-confidence-medium" />
          <h3 className="text-sm font-medium text-ink-secondary">
            LLM Suggestions
          </h3>
          <span className="rounded-full bg-confidence-medium/10 px-2 py-0.5 text-xs font-medium text-confidence-medium">
            {pendingCorrections.length} pending
          </span>
        </div>

        {pendingCorrections.length > 1 && (
          <button
            type="button"
            onClick={handleApplyAll}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              "bg-accent text-accent-ink hover:bg-accent-hover",
            )}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Apply All
          </button>
        )}
      </div>

      {/* 補正候補リスト */}
      <div className="divide-y divide-hairline">
        {corrections.map((correction, index) => (
          <div
            key={`correction-${correction.position}-${index}`}
            className={cn(
              "px-4 py-3 transition-colors",
              correction.applied && "bg-confidence-high/10",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              {/* 左側: 補正内容 */}
              <div className="flex-1">
                {/* 位置 + コード変更 */}
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-raised text-[10px] font-bold text-ink-secondary">
                    {correction.position + 1}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-sm border px-2 py-0.5 text-sm font-mono font-semibold",
                        "border-hairline bg-raised text-ink-secondary",
                        correction.applied && "line-through opacity-60",
                      )}
                    >
                      {correction.original_chord}
                    </span>

                    <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />

                    <span
                      className={cn(
                        "rounded-sm border px-2 py-0.5 text-sm font-mono font-semibold",
                        correction.applied
                          ? "border-confidence-high/40 bg-confidence-high/10 text-confidence-high"
                          : "border-accent bg-accent-subtle text-accent",
                      )}
                    >
                      {correction.suggested_chord}
                    </span>
                  </div>

                  {/* 確信度バッジ */}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-mono font-medium tabular-nums",
                      getConfidenceColor(correction.confidence),
                    )}
                  >
                    {Math.round(correction.confidence * 100)}%
                  </span>

                  {/* 適用済みバッジ */}
                  {correction.applied && (
                    <span className="flex items-center gap-0.5 rounded-full bg-confidence-high/10 px-1.5 py-0.5 text-[10px] font-medium text-confidence-high">
                      <Check className="h-2.5 w-2.5" />
                      Applied
                    </span>
                  )}
                </div>

                {/* 理由テキスト */}
                <p className="mb-1.5 text-xs text-ink-muted">
                  {correction.reasoning}
                </p>

                {/* 音楽理論ルールタグ */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      "bg-accent-subtle text-accent",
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
                          "rounded-full border px-2 py-0.5 text-[10px] font-mono font-medium transition-colors",
                          "border-hairline text-ink-muted hover:border-accent hover:bg-accent-subtle hover:text-accent",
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
                      "bg-accent text-accent-ink hover:bg-accent-hover",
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
                      "text-ink-secondary hover:bg-raised hover:text-ink",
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
