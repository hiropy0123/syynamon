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
        "w-72 rounded-xl border border-hairline bg-overlay p-4",
      )}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-label={`Edit chord: ${chord.chord}`}
    >
      {/* ヘッダー: 現在のコード名 + 閉じるボタン */}
      <div className="mb-3 flex items-start justify-between">
        <div className="flex flex-col">
          <span className="font-mono text-2xl font-bold text-ink">
            {chord.chord === "N" ? "N.C." : chord.chord}
          </span>
          <div className="mt-0.5 flex items-center gap-2 text-xs">
            <span
              className={cn(
                diatonic ? "text-ink-muted" : "text-nondiatonic",
              )}
            >
              {roman}
            </span>
            <span className={cn("font-mono tabular-nums", getConfidenceColor(chord.confidence))}>
              {Math.round(chord.confidence * 100)}%
            </span>
            <span className="font-mono tabular-nums text-ink-muted">
              {chord.start_time.toFixed(1)}s - {chord.end_time.toFixed(1)}s
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "rounded-md p-1 transition-colors",
            "text-ink-muted hover:bg-raised hover:text-ink",
          )}
          aria-label="Close editor"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ダイアトニックコード一覧 */}
      <div className="mb-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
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
                  "flex flex-col items-center rounded-sm border px-2.5 py-1.5 text-xs transition-colors",
                  isCurrentChord
                    ? "border-accent bg-accent-subtle text-accent"
                    : "border-hairline bg-raised text-ink-secondary hover:border-accent hover:bg-accent-subtle",
                )}
                aria-label={`Select chord ${dc}`}
              >
                <span className="font-mono font-semibold">{dc}</span>
                <span className="mt-0.5 text-[10px] text-ink-muted">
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
            "flex-1 rounded-md border px-3 py-1.5 text-sm font-mono",
            "border-hairline bg-raised text-ink placeholder:text-ink-muted",
            "focus:border-accent focus:outline-none",
          )}
          aria-label="Custom chord input"
        />
        <button
          type="submit"
          disabled={!customChord.trim()}
          className={cn(
            "rounded-md p-1.5 transition-colors",
            "bg-accent text-accent-ink hover:bg-accent-hover",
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
            "border border-hairline text-ink-secondary hover:bg-raised",
          )}
          aria-label="Cancel"
        >
          <X className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
