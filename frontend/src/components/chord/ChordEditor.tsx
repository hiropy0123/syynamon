"use client";

import { useCallback, useState } from "react";
import { X, Check, Music } from "lucide-react";
import { cn } from "@/lib/utils";
import { getDiatonicChords, isDiatonic, toRomanNumeral } from "@/lib/music-theory";
import { getConfidenceColor } from "@/lib/utils";
import type { ChordSegment } from "@/types/chord";

interface ChordEditorProps {
  chord: ChordSegment;
  keyInfo: { key: string; scale: "major" | "minor" };
  onUpdate: (newChord: string) => void;
  onClose: () => void;
}

export default function ChordEditor({
  chord,
  keyInfo,
  onUpdate,
  onClose,
}: ChordEditorProps) {
  const [customChord, setCustomChord] = useState(chord.chord);
  const diatonicChords = getDiatonicChords(keyInfo.key, keyInfo.scale);

  const handleDiatonicSelect = useCallback(
    (chordName: string) => {
      setCustomChord(chordName);
      onUpdate(chordName);
    },
    [onUpdate],
  );

  const handleCustomSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = customChord.trim();
      if (trimmed) {
        onUpdate(trimmed);
      }
    },
    [customChord, onUpdate],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose],
  );

  const roman = toRomanNumeral(chord.chord, keyInfo.key, keyInfo.scale);
  const diatonic = isDiatonic(chord.chord, keyInfo.key, keyInfo.scale);

  return (
    <div
      className={cn(
        "w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl",
        "dark:border-slate-700 dark:bg-slate-900",
      )}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-label={`Edit chord: ${chord.chord}`}
    >
      {/* ヘッダー: 現在のコード名 + 閉じるボタン */}
      <div className="mb-3 flex items-start justify-between">
        <div className="flex flex-col">
          <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {chord.chord === "N" ? "N.C." : chord.chord}
          </span>
          <div className="mt-0.5 flex items-center gap-2 text-xs">
            <span
              className={cn(
                diatonic
                  ? "text-slate-500 dark:text-slate-400"
                  : "text-orange-500 dark:text-orange-400",
              )}
            >
              {roman}
            </span>
            <span className={getConfidenceColor(chord.confidence)}>
              {Math.round(chord.confidence * 100)}%
            </span>
            <span className="text-slate-400 dark:text-slate-500">
              {chord.start_time.toFixed(1)}s - {chord.end_time.toFixed(1)}s
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "rounded-md p-1 transition-colors",
            "text-slate-400 hover:bg-slate-100 hover:text-slate-600",
            "dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300",
          )}
          aria-label="Close editor"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ダイアトニックコード一覧 */}
      <div className="mb-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Music className="h-3 w-3" />
          <span>
            Diatonic chords ({keyInfo.key} {keyInfo.scale})
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {diatonicChords.map((dc, index) => {
            const isCurrentChord = dc === chord.chord;
            return (
              <button
                key={dc}
                type="button"
                onClick={() => handleDiatonicSelect(dc)}
                className={cn(
                  "flex flex-col items-center rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                  isCurrentChord
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-600 dark:hover:bg-indigo-950/30",
                )}
                aria-label={`Select chord ${dc}`}
              >
                <span className="font-semibold">{dc}</span>
                <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                  {toRomanNumeral(dc, keyInfo.key, keyInfo.scale)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* カスタムコード入力 */}
      <form onSubmit={handleCustomSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={customChord}
          onChange={(e) => setCustomChord(e.target.value)}
          placeholder="Custom chord (e.g. Cm7)"
          className={cn(
            "flex-1 rounded-md border px-3 py-1.5 text-sm",
            "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400",
            "focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20",
            "dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500",
            "dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20",
          )}
          aria-label="Custom chord input"
        />
        <button
          type="submit"
          disabled={!customChord.trim()}
          className={cn(
            "rounded-md p-1.5 transition-colors",
            "bg-indigo-600 text-white hover:bg-indigo-700",
            "dark:bg-indigo-500 dark:hover:bg-indigo-600",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          aria-label="Save chord"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "rounded-md p-1.5 transition-colors",
            "border border-slate-200 text-slate-600 hover:bg-slate-100",
            "dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-800",
          )}
          aria-label="Cancel"
        >
          <X className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
