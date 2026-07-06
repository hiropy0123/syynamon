"use client";

import { useCallback, useMemo } from "react";
import { cn } from "@/lib/utils";
import { dataColors, hexToRgba } from "@/styles/tokens";
import type { StructureSegment } from "@/types/analysis";

interface StructureMapProps {
  structure: StructureSegment[];
  duration: number;
  currentTime: number;
  onSectionClick: (time: number) => void;
}

/** セクションラベルに基づく配色マップ(hex はデザイントークン) */
const SECTION_COLORS: Record<string, string> = {
  intro: dataColors["--section-intro"],
  outro: dataColors["--section-intro"],
  verse: dataColors["--section-verse"],
  "pre-chorus": dataColors["--section-prechorus"],
  prechorus: dataColors["--section-prechorus"],
  chorus: dataColors["--section-chorus"],
  bridge: dataColors["--section-bridge"],
  solo: dataColors["--section-solo"],
  interlude: dataColors["--section-solo"],
};

/** ラベルの正規化（大文字小文字、数字除去）でカラーマップを検索 */
function getSectionColor(label: string): string {
  const normalized = label.toLowerCase().replace(/[\d\s]/g, "").trim();

  // 完全一致
  if (SECTION_COLORS[normalized]) {
    return SECTION_COLORS[normalized];
  }

  // 部分一致
  for (const [key, color] of Object.entries(SECTION_COLORS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return color;
    }
  }

  // デフォルト
  return dataColors["--section-intro"];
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
      <div className="py-4 text-center text-sm text-ink-muted">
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
          "border border-hairline"
        )}
      >
        {/* セクションブロック */}
        {structure.map((segment, index) => {
          const widthPercent =
            ((segment.end_time - segment.start_time) / duration) * 100;
          const color = getSectionColor(segment.label);

          return (
            <div
              key={`${segment.label}-${segment.start_time}-${index}`}
              className="flex items-center justify-center overflow-hidden border-r border-hairline transition-opacity last:border-r-0 hover:opacity-80"
              style={{
                width: `${widthPercent}%`,
                borderLeftWidth: 3,
                borderLeftColor: color,
                backgroundColor: hexToRgba(color, 0.14),
                color,
              }}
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
          className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-accent shadow-sm shadow-accent/50"
          style={{ left: `${cursorPercent}%` }}
        >
          {/* カーソル上部のハンドル */}
          <div className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-accent" />
        </div>
      </div>

      {/* 凡例 */}
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {Array.from(new Set(structure.map((s) => s.label))).map((label) => {
          const color = getSectionColor(label);
          return (
            <div key={label} className="flex items-center gap-1">
              <div
                className="h-2.5 w-2.5 rounded-sm border"
                style={{
                  backgroundColor: hexToRgba(color, 0.14),
                  borderColor: color,
                }}
              />
              <span className="text-xs text-ink-muted">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
