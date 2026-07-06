"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { toRomanNumeral, isDiatonic } from "@/lib/music-theory";
import { getConfidenceColor, getConfidenceHex } from "@/lib/utils";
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

  if (chords.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed border-hairline px-4 py-8 text-sm text-ink-muted">
        No chord data available
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline bg-surface">
      {/* ヘッダー */}
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          Chord Progression
        </h3>
        <span className="font-mono text-xs text-ink-muted">
          Key: {keyInfo.key} {keyInfo.scale}
        </span>
      </div>

      {/* 横スクロール可能なタイムライン */}
      <div
        ref={scrollRef}
        className="flex gap-1.5 overflow-x-auto px-4 py-3 scrollbar-thin"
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
                "relative flex shrink-0 flex-col items-center gap-0.5 overflow-hidden rounded-sm border px-3 pb-2.5 pt-2",
                "transition-colors duration-150",
                isActive
                  ? "border-accent bg-accent-subtle"
                  : "border-hairline bg-raised hover:border-strong",
              )}
              aria-label={`Chord ${chord.chord} at ${chord.start_time.toFixed(1)}s`}
              aria-current={isActive ? "true" : undefined}
            >
              {/* コード名 */}
              <span
                className={cn(
                  "font-mono text-[15px] font-semibold",
                  isActive ? "text-accent" : "text-ink",
                  chord.chord === "N" && "italic text-ink-muted",
                )}
              >
                {chord.chord === "N" ? "N.C." : chord.chord}
              </span>

              {/* ローマ数字 */}
              <span
                className={cn(
                  "font-mono text-[10px]",
                  diatonic ? "text-ink-muted" : "text-nondiatonic",
                )}
              >
                {roman}
              </span>

              {/* 確信度(数値 + 下辺カラーバー) */}
              <span
                className={cn(
                  "font-mono text-[9px] tabular-nums",
                  getConfidenceColor(chord.confidence),
                )}
              >
                {Math.round(chord.confidence * 100)}%
              </span>
              <span
                className="absolute inset-x-0 bottom-0 h-0.5"
                style={{ backgroundColor: getConfidenceHex(chord.confidence) }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
