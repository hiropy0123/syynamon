"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, FileAudio, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/lib/utils";

const ACCEPTED_TYPES = ["audio/mpeg", "audio/wav"];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

interface AudioUploaderProps {
  onFileSelected: (file: File) => void;
}

/** ドラッグ & ドロップ対応の音声ファイルアップロードゾーン */
export function AudioUploader({ onFileSelected }: AudioUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /** ファイルバリデーション */
  const validateFile = useCallback((file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return "対応形式は MP3 (.mp3) または WAV (.wav) のみです。";
    }
    if (file.size > MAX_FILE_SIZE) {
      return `ファイルサイズが上限（${formatFileSize(MAX_FILE_SIZE)}）を超えています。`;
    }
    return null;
  }, []);

  /** ファイル選択処理 */
  const handleFile = useCallback(
    (file: File) => {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        setSelectedFile(null);
        return;
      }
      setError(null);
      setSelectedFile(file);
      onFileSelected(file);
    },
    [validateFile, onFileSelected]
  );

  /** ドラッグイベントハンドラ */
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  /** input change ハンドラ */
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  /** ファイル選択をリセット */
  const clearSelection = useCallback(() => {
    setSelectedFile(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  return (
    <div className="w-full">
      {/* ドロップゾーン */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            inputRef.current?.click();
          }
        }}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center justify-center",
          "rounded-lg border border-dashed p-8 transition-colors duration-150",
          "border-strong bg-surface hover:border-accent",
          isDragging && "border-accent bg-accent-subtle"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,audio/mpeg,audio/wav"
          onChange={handleInputChange}
          className="hidden"
          aria-label="音声ファイルを選択"
        />

        <Upload
          className={cn(
            "mb-3 h-10 w-10 transition-colors duration-150",
            "text-ink-muted group-hover:text-accent",
            isDragging && "text-accent"
          )}
        />

        <p className="mb-1 text-sm font-medium text-ink-secondary">
          {isDragging
            ? "ここにドロップしてアップロード"
            : "クリックまたはドラッグ & ドロップ"}
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          MP3 / WAV — MAX {formatFileSize(MAX_FILE_SIZE)}
        </p>
      </div>

      {/* エラー表示 */}
      {error && (
        <div className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* 選択済みファイル情報 */}
      {selectedFile && !error && (
        <div className="mt-3 flex items-center gap-3 rounded-md border border-hairline bg-raised px-4 py-3">
          <FileAudio className="h-5 w-5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">
              {selectedFile.name}
            </p>
            <p className="font-mono text-xs tabular-nums text-ink-muted">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearSelection();
            }}
            className="rounded-sm p-1 text-ink-muted transition-colors duration-150 hover:bg-overlay hover:text-ink"
            aria-label="選択を解除"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
