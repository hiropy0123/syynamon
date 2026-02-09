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
          "rounded-xl border-2 border-dashed p-8 transition-all duration-200",
          "border-zinc-300 bg-zinc-50 hover:border-violet-400 hover:bg-violet-50/50",
          "dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-violet-500 dark:hover:bg-violet-950/30",
          isDragging && [
            "border-violet-500 bg-violet-50 ring-2 ring-violet-500/20",
            "dark:border-violet-400 dark:bg-violet-950/50 dark:ring-violet-400/20",
          ]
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
            "mb-3 h-10 w-10 transition-colors",
            "text-zinc-400 group-hover:text-violet-500",
            "dark:text-zinc-600 dark:group-hover:text-violet-400",
            isDragging && "text-violet-500 dark:text-violet-400"
          )}
        />

        <p className="mb-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {isDragging
            ? "ここにドロップしてアップロード"
            : "クリックまたはドラッグ & ドロップ"}
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          MP3 / WAV (最大 {formatFileSize(MAX_FILE_SIZE)})
        </p>
      </div>

      {/* エラー表示 */}
      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
          {error}
        </div>
      )}

      {/* 選択済みファイル情報 */}
      {selectedFile && !error && (
        <div
          className={cn(
            "mt-3 flex items-center gap-3 rounded-lg border px-4 py-3",
            "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
          )}
        >
          <FileAudio className="h-5 w-5 shrink-0 text-violet-500 dark:text-violet-400" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {selectedFile.name}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-500">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearSelection();
            }}
            className={cn(
              "rounded-md p-1 transition-colors",
              "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600",
              "dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
            )}
            aria-label="選択を解除"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
