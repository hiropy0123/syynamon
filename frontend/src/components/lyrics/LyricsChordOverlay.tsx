import { useMemo } from "react";
import { cn } from "@/lib/utils";
import type { LyricSegment } from "@/types/lyrics";
import type { ChordSegment } from "@/types/chord";

interface LyricsChordOverlayProps {
  lyrics: LyricSegment[];
  chords: ChordSegment[];
}

/** 歌詞セグメントに重なるコードを取得する */
function getOverlappingChords(
  segment: LyricSegment,
  chords: ChordSegment[]
): ChordSegment[] {
  return chords.filter(
    (chord) =>
      chord.start_time < segment.end_time &&
      chord.end_time > segment.start_time
  );
}

/**
 * コードと歌詞テキストを位置合わせして配置する。
 * 各コードの開始位置をセグメント内の相対位置に基づいて算出し、
 * コード行と歌詞行を生成する。
 */
function buildAlignedLines(
  segment: LyricSegment,
  overlapping: ChordSegment[]
): { chordLine: Array<{ chord: string; offset: number }>; lyricText: string } {
  const segDuration = segment.end_time - segment.start_time;
  const textLength = segment.text.length;

  const chordLine = overlapping.map((chord) => {
    // コード開始時点のセグメント内相対位置 (0-1)
    const relativeStart = Math.max(
      0,
      (chord.start_time - segment.start_time) / segDuration
    );
    // テキスト上のオフセット文字位置
    const offset = Math.min(
      Math.floor(relativeStart * textLength),
      Math.max(0, textLength - chord.chord.length)
    );
    return { chord: chord.chord, offset };
  });

  return { chordLine, lyricText: segment.text };
}

/**
 * コード行をスペース区切りの文字列にレンダリングする。
 * 各コードを対応するオフセット位置に配置する。
 */
function renderChordString(
  items: Array<{ chord: string; offset: number }>
): string {
  if (items.length === 0) return "";

  let result = "";
  let cursor = 0;

  // オフセット順にソート
  const sorted = [...items].sort((a, b) => a.offset - b.offset);

  for (const item of sorted) {
    // 前のコードと重ならないようにスペースを挿入
    const padding = Math.max(0, item.offset - cursor);
    result += " ".repeat(padding) + item.chord;
    cursor = item.offset + item.chord.length;
  }

  return result;
}

/** コード＋歌詞オーバーレイ表示 - 伝統的コードシート形式（エクスポートプレビュー用） */
export function LyricsChordOverlay({
  lyrics,
  chords,
}: LyricsChordOverlayProps) {
  const lines = useMemo(() => {
    return lyrics.map((segment) => {
      const overlapping = getOverlappingChords(segment, chords);
      return buildAlignedLines(segment, overlapping);
    });
  }, [lyrics, chords]);

  if (lyrics.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-zinc-400 dark:text-zinc-500">
        歌詞データがありません
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-zinc-200 bg-white p-6",
        "dark:border-zinc-800 dark:bg-zinc-950",
        "font-mono text-sm leading-relaxed"
      )}
    >
      <div className="space-y-4">
        {lines.map((line, index) => (
          <div key={`line-${lyrics[index].start_time}-${index}`}>
            {/* コード行 */}
            {line.chordLine.length > 0 && (
              <pre
                className={cn(
                  "whitespace-pre font-mono text-sm font-bold",
                  "text-violet-600 dark:text-violet-400"
                )}
              >
                {renderChordString(line.chordLine)}
              </pre>
            )}

            {/* 歌詞行 */}
            <pre
              className={cn(
                "whitespace-pre-wrap font-mono text-sm",
                "text-zinc-800 dark:text-zinc-200"
              )}
            >
              {line.lyricText}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
