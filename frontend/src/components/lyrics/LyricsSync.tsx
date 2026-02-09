"use client";

import { useEffect, useRef, useMemo, useCallback } from "react";
import { Clock, Music } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import type { LyricSegment } from "@/types/lyrics";
import type { ChordSegment } from "@/types/chord";

interface LyricsSyncProps {
  lyrics: LyricSegment[];
  chords: ChordSegment[];
  currentTime: number;
  onSegmentClick: (time: number) => void;
}

/** 現在の再生位置に対応する歌詞セグメントのインデックスを返す */
function findCurrentSegmentIndex(
  lyrics: LyricSegment[],
  currentTime: number
): number {
  return lyrics.findIndex(
    (seg) => currentTime >= seg.start_time && currentTime < seg.end_time
  );
}

/** 指定された歌詞セグメントに時間的に重なるコードを返す */
function findOverlappingChords(
  segment: LyricSegment,
  chords: ChordSegment[]
): ChordSegment[] {
  return chords.filter(
    (chord) =>
      chord.start_time < segment.end_time &&
      chord.end_time > segment.start_time
  );
}

/** 歌詞同期表示コンポーネント - 再生位置に追従してハイライト＆自動スクロール */
export function LyricsSync({
  lyrics,
  chords,
  currentTime,
  onSegmentClick,
}: LyricsSyncProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  const currentIndex = useMemo(
    () => findCurrentSegmentIndex(lyrics, currentTime),
    [lyrics, currentTime]
  );

  // 現在のセグメントが変わったらスムーズスクロール
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      activeRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [currentIndex]);

  const handleSegmentClick = useCallback(
    (time: number) => {
      onSegmentClick(time);
    },
    [onSegmentClick]
  );

  if (lyrics.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-zinc-400 dark:text-zinc-500">
        <Music className="h-8 w-8" />
        <p className="text-sm">歌詞データがありません</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-full overflow-y-auto",
        "rounded-lg border border-zinc-200 bg-white",
        "dark:border-zinc-800 dark:bg-zinc-950",
        "scrollbar-thin scrollbar-thumb-zinc-300 dark:scrollbar-thumb-zinc-700"
      )}
    >
      <div className="space-y-1 p-4">
        {lyrics.map((segment, index) => {
          const isActive = index === currentIndex;
          const overlappingChords = findOverlappingChords(segment, chords);

          return (
            <div
              key={`${segment.start_time}-${index}`}
              ref={isActive ? activeRef : undefined}
              role="button"
              tabIndex={0}
              onClick={() => handleSegmentClick(segment.start_time)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSegmentClick(segment.start_time);
                }
              }}
              className={cn(
                "group flex cursor-pointer gap-3 rounded-md px-3 py-2 transition-all",
                isActive
                  ? "bg-violet-100 dark:bg-violet-900/30"
                  : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
              )}
            >
              {/* タイムスタンプ */}
              <div
                className={cn(
                  "flex shrink-0 items-center gap-1 pt-0.5 font-mono text-xs",
                  isActive
                    ? "text-violet-600 dark:text-violet-400"
                    : "text-zinc-400 dark:text-zinc-500"
                )}
              >
                <Clock className="h-3 w-3" />
                <span>{formatTime(segment.start_time)}</span>
              </div>

              {/* コード＋歌詞 */}
              <div className="min-w-0 flex-1">
                {/* 重なるコード名 */}
                {overlappingChords.length > 0 && (
                  <div className="mb-0.5 flex flex-wrap gap-1.5">
                    {overlappingChords.map((chord, ci) => (
                      <span
                        key={`${chord.start_time}-${ci}`}
                        className={cn(
                          "inline-block rounded px-1.5 py-0.5 font-mono text-xs font-semibold",
                          isActive
                            ? "bg-violet-200 text-violet-800 dark:bg-violet-800 dark:text-violet-200"
                            : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                        )}
                      >
                        {chord.chord}
                      </span>
                    ))}
                  </div>
                )}

                {/* 歌詞テキスト */}
                <p
                  className={cn(
                    "text-sm leading-relaxed",
                    isActive
                      ? "font-bold text-zinc-900 dark:text-zinc-50"
                      : "text-zinc-700 dark:text-zinc-300"
                  )}
                >
                  {segment.text}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
