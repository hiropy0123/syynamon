import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { dataColors, hexToRgba, REGION_ALPHA } from "@/styles/tokens";

/** Tailwind クラスの結合ヘルパー */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 秒数を MM:SS 形式にフォーマット */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** ファイルサイズを人間が読める形式に変換 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** 確信度に応じたセマンティックテキストクラスを返す */
export function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.7) return "text-confidence-high";
  if (confidence >= 0.4) return "text-confidence-medium";
  return "text-confidence-low";
}

/** 確信度に応じたデータ色 hex を返す */
export function getConfidenceHex(confidence: number): string {
  if (confidence >= 0.7) return dataColors["--confidence-high"];
  if (confidence >= 0.4) return dataColors["--confidence-medium"];
  return dataColors["--confidence-low"];
}

/** 確信度に応じた背景色(WaveSurfer リージョン用、16% 透過) */
export function getConfidenceRegionColor(confidence: number): string {
  return hexToRgba(getConfidenceHex(confidence), REGION_ALPHA);
}
