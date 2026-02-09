"use client";

import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { toRomanNumeral, isDiatonic } from "@/lib/music-theory";
import { getConfidenceColor } from "@/lib/utils";
import type { ChordSegment } from "@/types/chord";

interface ChordTimelineProps {
  chords: ChordSegment[];
  keyInfo: { key: string; scale: "major" | "minor" };
  currentTime: number;
  onChordClick: (index: number) => void;
}

export default function ChordTimeline({
  chords,
  keyInfo,
  currentTime,
  onChordClick,
}: ChordTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  /** 現在再生中のコードインデックスを取得 */
  const activeIndex = chords.findIndex(
    (c) => c.start_time <= currentTime && currentTime < c.end_time,
  );

  /** アクティブなコードが中央に来るよう自動スクロール */
  useEffect(() => {
    if (activeRef.current && scrollRef.current) {
      const container = scrollRef.current;
      const element = activeRef.current;
      const containerRect = container.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();

      const scrollLeft =
        element.offsetLeft -
        container.offsetLeft -
        containerRect.width / 2 +
        elementRect.width / 2;

      container.scrollTo({
        left: scrollLeft,
        behavior: "smooth",
      });
    }
  }, [activeIndex]);

  /** 確信度に応じたバッジ背景色 */
  const getConfidenceBg = useCallback((confidence: number): string => {
    if (confidence >= 0.7)
      return "bg-green-100 border-green-300 dark:bg-green-900/30 dark:border-green-700";
    if (confidence >= 0.4)
      return "bg-yellow-100 border-yellow-300 dark:bg-yellow-900/30 dark:border-yellow-700";
    return "bg-red-100 border-red-300 dark:bg-red-900/30 dark:border-red-700";
  }, []);

  if (chords.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-300 px-4 py-8 text-sm text-slate-400 dark:border-slate-600 dark:text-slate-500">
        No chord data available
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      {/* ヘッダー */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-700">
        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Chord Progression
        </h3>
        <span className="text-xs text-slate-400 dark:text-slate-500">
          Key: {keyInfo.key} {keyInfo.scale}
        </span>
      </div>

      {/* 横スクロール可能なタイムライン */}
      <div
        ref={scrollRef}
        className="flex gap-1.5 overflow-x-auto px-4 py-3 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-600"
      >
        {chords.map((chord, index) => {
          const isActive = index === activeIndex;
          const diatonic = isDiatonic(chord.chord, keyInfo.key, keyInfo.scale);
          const roman = toRomanNumeral(
            chord.chord,
            keyInfo.key,
            keyInfo.scale,
          );

          return (
            <button
              key={`${chord.start_time}-${index}`}
              ref={isActive ? activeRef : undefined}
              type="button"
              onClick={() => onChordClick(index)}
              className={cn(
                "flex flex-shrink-0 flex-col items-center gap-0.5 rounded-md border px-3 py-2 transition-all",
                "hover:shadow-sm",
                isActive
                  ? "border-indigo-500 bg-indigo-50 shadow-md ring-2 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-950/50 dark:ring-indigo-400/20"
                  : getConfidenceBg(chord.confidence),
                !diatonic &&
                  !isActive &&
                  "ring-1 ring-orange-400/40 dark:ring-orange-500/30",
              )}
              aria-label={`Chord ${chord.chord} at ${chord.start_time.toFixed(1)}s`}
              aria-current={isActive ? "true" : undefined}
            >
              {/* コード名 */}
              <span
                className={cn(
                  "text-sm font-bold",
                  isActive
                    ? "text-indigo-700 dark:text-indigo-300"
                    : "text-slate-800 dark:text-slate-200",
                  chord.chord === "N" && "italic text-slate-400",
                )}
              >
                {chord.chord === "N" ? "N.C." : chord.chord}
              </span>

              {/* ローマ数字 */}
              <span
                className={cn(
                  "text-[10px]",
                  isActive
                    ? "text-indigo-500 dark:text-indigo-400"
                    : diatonic
                      ? "text-slate-500 dark:text-slate-400"
                      : "text-orange-500 dark:text-orange-400",
                )}
              >
                {roman}
              </span>

              {/* 確信度インジケーター */}
              <span
                className={cn(
                  "text-[9px]",
                  getConfidenceColor(chord.confidence),
                )}
              >
                {Math.round(chord.confidence * 100)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
