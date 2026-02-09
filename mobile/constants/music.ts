/** 12音名 */
export const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

/** コードタイプからカラーキーへのマッピング */
export function getChordColorKey(
  chord: string
): "major" | "minor" | "seventh" | "diminished" | "augmented" | "suspended" {
  const lower = chord.toLowerCase();
  if (lower.includes("dim")) return "diminished";
  if (lower.includes("aug") || lower.includes("+")) return "augmented";
  if (lower.includes("sus")) return "suspended";
  if (
    lower.includes("7") ||
    lower.includes("9") ||
    lower.includes("11") ||
    lower.includes("13")
  )
    return "seventh";
  if (lower.includes("m") && !lower.includes("maj")) return "minor";
  return "major";
}
