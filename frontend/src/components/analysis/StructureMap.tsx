"use client";

import { useCallback, useMemo } from "react";
import { cn } from "@/lib/utils";
import type { StructureSegment } from "@/types/analysis";

interface StructureMapProps {
  structure: StructureSegment[];
  duration: number;
  currentTime: number;
  onSectionClick: (time: number) => void;
}

/** セクションラベルに基づく配色マップ */
const SECTION_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  intro: {
    bg: "bg-zinc-200 dark:bg-zinc-700",
    text: "text-zinc-700 dark:text-zinc-300",
    border: "border-zinc-300 dark:border-zinc-600",
  },
  outro: {
    bg: "bg-zinc-200 dark:bg-zinc-700",
    text: "text-zinc-700 dark:text-zinc-300",
    border: "border-zinc-300 dark:border-zinc-600",
  },
  verse: {
    bg: "bg-blue-200 dark:bg-blue-800",
    text: "text-blue-800 dark:text-blue-200",
    border: "border-blue-300 dark:border-blue-700",
  },
  "pre-chorus": {
    bg: "bg-indigo-200 dark:bg-indigo-800",
    text: "text-indigo-800 dark:text-indigo-200",
    border: "border-indigo-300 dark:border-indigo-700",
  },
  prechorus: {
    bg: "bg-indigo-200 dark:bg-indigo-800",
    text: "text-indigo-800 dark:text-indigo-200",
    border: "border-indigo-300 dark:border-indigo-700",
  },
  chorus: {
    bg: "bg-pink-200 dark:bg-pink-800",
    text: "text-pink-800 dark:text-pink-200",
    border: "border-pink-300 dark:border-pink-700",
  },
  bridge: {
    bg: "bg-amber-200 dark:bg-amber-800",
    text: "text-amber-800 dark:text-amber-200",
    border: "border-amber-300 dark:border-amber-700",
  },
  solo: {
    bg: "bg-green-200 dark:bg-green-800",
    text: "text-green-800 dark:text-green-200",
    border: "border-green-300 dark:border-green-700",
  },
  interlude: {
    bg: "bg-green-200 dark:bg-green-800",
    text: "text-green-800 dark:text-green-200",
    border: "border-green-300 dark:border-green-700",
  },
};

/** ラベルの正規化（大文字小文字、数字除去）でカラーマップを検索 */
function getSectionColor(label: string): {
  bg: string;
  text: string;
  border: string;
} {
  const normalized = label.toLowerCase().replace(/[\d\s]/g, "").trim();

  // 完全一致
  if (SECTION_COLORS[normalized]) {
    return SECTION_COLORS[normalized];
  }

  // 部分一致
  for (const [key, colors] of Object.entries(SECTION_COLORS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return colors;
    }
  }

  // デフォルト
  return {
    bg: "bg-zinc-100 dark:bg-zinc-800",
    text: "text-zinc-600 dark:text-zinc-400",
    border: "border-zinc-200 dark:border-zinc-700",
  };
}

/** 楽曲構造マップ - セクションを水平バーで表示し、再生位置カーソルを描画 */
export function StructureMap({
  structure,
  duration,
  currentTime,
  onSectionClick,
}: StructureMapProps) {
  const cursorPercent = useMemo(() => {
    if (duration <= 0) return 0;
    return Math.min(100, Math.max(0, (currentTime / duration) * 100));
  }, [currentTime, duration]);

  const handleBarClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percent = x / rect.width;
      const time = percent * duration;
      onSectionClick(Math.max(0, Math.min(duration, time)));
    },
    [duration, onSectionClick]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const step = duration * 0.05; // 5% ずつ移動
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onSectionClick(Math.min(duration, currentTime + step));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        onSectionClick(Math.max(0, currentTime - step));
      }
    },
    [currentTime, duration, onSectionClick]
  );

  if (structure.length === 0 || duration <= 0) {
    return (
      <div className="py-4 text-center text-sm text-zinc-400 dark:text-zinc-500">
        構造データがありません
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* 構造バー */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="楽曲構造マップ"
        aria-valuemin={0}
        aria-valuemax={duration}
        aria-valuenow={currentTime}
        onClick={handleBarClick}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex h-10 w-full cursor-pointer overflow-hidden rounded-lg",
          "border border-zinc-200 dark:border-zinc-700"
        )}
      >
        {/* セクションブロック */}
        {structure.map((segment, index) => {
          const widthPercent =
            ((segment.end_time - segment.start_time) / duration) * 100;
          const colors = getSectionColor(segment.label);

          return (
            <div
              key={`${segment.label}-${segment.start_time}-${index}`}
              className={cn(
                "flex items-center justify-center overflow-hidden border-r last:border-r-0",
                colors.bg,
                colors.text,
                colors.border,
                "transition-opacity hover:opacity-80"
              )}
              style={{ width: `${widthPercent}%` }}
              title={`${segment.label} (${Math.round(segment.start_time)}s - ${Math.round(segment.end_time)}s)`}
            >
              {/* 十分な幅がある場合のみラベルを表示 */}
              {widthPercent > 5 && (
                <span className="truncate px-1 text-xs font-semibold">
                  {segment.label}
                </span>
              )}
            </div>
          );
        })}

        {/* 再生位置カーソル */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-red-500 shadow-sm shadow-red-500/50"
          style={{ left: `${cursorPercent}%` }}
        >
          {/* カーソル上部のハンドル */}
          <div className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-red-500" />
        </div>
      </div>

      {/* 凡例 */}
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {Array.from(new Set(structure.map((s) => s.label))).map((label) => {
          const colors = getSectionColor(label);
          return (
            <div key={label} className="flex items-center gap-1">
              <div
                className={cn("h-2.5 w-2.5 rounded-sm", colors.bg, "border", colors.border)}
              />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
