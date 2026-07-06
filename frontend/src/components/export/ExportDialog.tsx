"use client";

import { useState, useMemo, useCallback } from "react";
import { Download, Copy, X } from "lucide-react";
import { cn, formatTime } from "@/lib/utils";
import type { ChordSegment } from "@/types/chord";
import type { LyricSegment } from "@/types/lyrics";
import type { AnalysisMetadata } from "@/types/analysis";

type ExportFormat = "text" | "json" | "srt";

interface ExportDialogProps {
  chords: ChordSegment[];
  lyrics?: LyricSegment[];
  metadata: AnalysisMetadata;
  isOpen: boolean;
  onClose: () => void;
}

/** コード進行をテキスト形式にフォーマット: [MM:SS] Chord | Chord | ... */
function formatTextExport(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
): string {
  const lines: string[] = [];

  lines.push(`# ${metadata.filename}`);
  lines.push(`# Key: ${metadata.key} ${metadata.scale} | BPM: ${metadata.bpm} | Time: ${metadata.time_signature}`);
  lines.push("");

  // ビートグループ単位（4拍ごと）でまとめる
  const groupSize = 4;
  for (let i = 0; i < chords.length; i += groupSize) {
    const group = chords.slice(i, i + groupSize);
    const timestamp = formatTime(group[0].start_time);
    const chordNames = group.map((c) => c.chord).join(" | ");
    lines.push(`[${timestamp}] ${chordNames}`);
  }

  return lines.join("\n");
}

/** 歌詞を SRT 字幕形式にフォーマット */
function formatSrtExport(lyrics: LyricSegment[]): string {
  return lyrics
    .map((segment, index) => {
      const num = index + 1;
      const start = formatSrtTimestamp(segment.start_time);
      const end = formatSrtTimestamp(segment.end_time);
      return `${num}\n${start} --> ${end}\n${segment.text}\n`;
    })
    .join("\n");
}

/** 秒数を SRT タイムスタンプ形式 (HH:MM:SS,mmm) に変換 */
function formatSrtTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return [
    h.toString().padStart(2, "0"),
    m.toString().padStart(2, "0"),
    s.toString().padStart(2, "0"),
  ].join(":") + `,${ms.toString().padStart(3, "0")}`;
}

/** JSON エクスポートデータを生成 */
function formatJsonExport(
  chords: ChordSegment[],
  lyrics: LyricSegment[] | undefined,
  metadata: AnalysisMetadata
): string {
  const data = {
    metadata,
    chords,
    ...(lyrics && lyrics.length > 0 ? { lyrics } : {}),
  };
  return JSON.stringify(data, null, 2);
}

/** エクスポートダイアログ - テキスト/JSON/SRT 形式で解析結果をダウンロード・コピー */
export function ExportDialog({
  chords,
  lyrics,
  metadata,
  isOpen,
  onClose,
}: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("text");
  const [copied, setCopied] = useState(false);

  const hasLyrics = lyrics && lyrics.length > 0;

  const preview = useMemo(() => {
    switch (format) {
      case "text":
        return formatTextExport(chords, metadata);
      case "json":
        return formatJsonExport(chords, lyrics, metadata);
      case "srt":
        return hasLyrics
          ? formatSrtExport(lyrics)
          : "// 歌詞データがないため SRT を生成できません";
      default:
        return "";
    }
  }, [format, chords, lyrics, metadata, hasLyrics]);

  const fileExtension = useMemo(() => {
    switch (format) {
      case "text":
        return "txt";
      case "json":
        return "json";
      case "srt":
        return "srt";
    }
  }, [format]);

  const mimeType = useMemo(() => {
    switch (format) {
      case "text":
        return "text/plain";
      case "json":
        return "application/json";
      case "srt":
        return "text/srt";
    }
  }, [format]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([preview], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = metadata.filename.replace(/\.[^.]+$/, "");
    a.href = url;
    a.download = `${baseName}-chords.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [preview, mimeType, fileExtension, metadata.filename]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(preview);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // フォールバック: execCommand
      const textarea = document.createElement("textarea");
      textarea.value = preview;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [preview]);

  if (!isOpen) return null;

  const formatOptions: Array<{
    value: ExportFormat;
    label: string;
    description: string;
    disabled?: boolean;
  }> = [
    {
      value: "text",
      label: "Text",
      description: "コード進行テキスト ([MM:SS] Chord | Chord | ...)",
    },
    {
      value: "json",
      label: "JSON",
      description: "構造化データ（全フィールド含む）",
    },
    {
      value: "srt",
      label: "SRT",
      description: "字幕形式の歌詞ファイル",
      disabled: !hasLyrics,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* オーバーレイ背景 */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="presentation"
      />

      {/* ダイアログ本体 */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="エクスポート"
        className={cn(
          "relative z-10 w-full max-w-2xl",
          "rounded-xl border border-hairline bg-overlay",
          "mx-4 max-h-[90vh] overflow-hidden"
        )}
      >
        {/* ヘッダー */}
        <div
          className={cn(
            "flex items-center justify-between px-6 py-4",
            "border-b border-hairline"
          )}
        >
          <h2 className="text-lg font-semibold text-ink">
            エクスポート
          </h2>
          <button
            onClick={onClose}
            className={cn(
              "rounded-md p-1.5 transition-colors",
              "text-ink-muted hover:bg-raised hover:text-ink"
            )}
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* コンテンツ */}
        <div className="overflow-y-auto p-6" style={{ maxHeight: "calc(90vh - 140px)" }}>
          {/* フォーマット選択 */}
          <fieldset className="mb-4">
            <legend className="mb-2 text-sm font-medium text-ink-secondary">
              出力形式
            </legend>
            <div className="space-y-2">
              {formatOptions.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-md border px-4 py-3 transition-colors",
                    format === option.value
                      ? "border-accent bg-accent-subtle"
                      : "border-hairline hover:bg-raised",
                    option.disabled && "cursor-not-allowed opacity-50"
                  )}
                >
                  <input
                    type="radio"
                    name="export-format"
                    value={option.value}
                    checked={format === option.value}
                    disabled={option.disabled}
                    onChange={() => setFormat(option.value)}
                    className="mt-0.5 accent-accent"
                  />
                  <div>
                    <span className="text-sm font-semibold text-ink">
                      {option.label}
                    </span>
                    <p className="text-xs text-ink-muted">
                      {option.description}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </fieldset>

          {/* プレビュー */}
          <div className="mb-4">
            <p className="mb-2 text-sm font-medium text-ink-secondary">
              プレビュー
            </p>
            <pre
              className={cn(
                "max-h-64 overflow-auto rounded-md p-4 font-mono text-xs leading-relaxed",
                "border border-hairline bg-raised",
                "text-ink-secondary"
              )}
            >
              {preview}
            </pre>
          </div>
        </div>

        {/* フッター */}
        <div
          className={cn(
            "flex items-center justify-end gap-3 px-6 py-4",
            "border-t border-hairline"
          )}
        >
          <button
            onClick={handleCopy}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
              "border border-hairline text-ink-secondary",
              "hover:bg-raised"
            )}
          >
            <Copy className="h-4 w-4" />
            {copied ? "コピーしました" : "クリップボードにコピー"}
          </button>
          <button
            onClick={handleDownload}
            disabled={format === "srt" && !hasLyrics}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
              "bg-accent text-accent-ink hover:bg-accent-hover",
              "disabled:cursor-not-allowed disabled:opacity-50"
            )}
          >
            <Download className="h-4 w-4" />
            ダウンロード
          </button>
        </div>
      </div>
    </div>
  );
}
