/** フロント側の音楽理論ユーティリティ */

const NOTE_NAMES = [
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

const FLAT_NAMES: Record<string, string> = {
  "C#": "Db",
  "D#": "Eb",
  "F#": "Gb",
  "G#": "Ab",
  "A#": "Bb",
};

/** メジャーキーのダイアトニックコード */
const MAJOR_DIATONIC_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_DIATONIC_TYPES = ["", "m", "m", "", "", "m", "dim"];
const MAJOR_ROMAN = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];

/** マイナーキーのダイアトニックコード */
const MINOR_DIATONIC_INTERVALS = [0, 2, 3, 5, 7, 8, 10];
const MINOR_DIATONIC_TYPES = ["m", "dim", "", "m", "m", "", ""];
const MINOR_ROMAN = ["i", "ii°", "III", "iv", "v", "VI", "VII"];

/** フラット系キーの判定 */
const FLAT_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"]);

/** ルート音名から半音インデックスを取得 */
function noteIndex(note: string): number {
  const normalized = note.replace("b", "").replace("#", "");
  let idx = NOTE_NAMES.indexOf(normalized as (typeof NOTE_NAMES)[number]);
  if (idx === -1) return -1;
  if (note.includes("#")) idx = (idx + 1) % 12;
  if (note.includes("b")) idx = (idx + 11) % 12;
  return idx;
}

/** ダイアトニックコード一覧を取得 */
export function getDiatonicChords(key: string, scale: "major" | "minor"): string[] {
  const rootIdx = noteIndex(key);
  if (rootIdx === -1) return [];

  const intervals = scale === "major" ? MAJOR_DIATONIC_INTERVALS : MINOR_DIATONIC_INTERVALS;
  const types = scale === "major" ? MAJOR_DIATONIC_TYPES : MINOR_DIATONIC_TYPES;
  const useFlatKey = FLAT_KEYS.has(key) || FLAT_KEYS.has(key + "m");

  return intervals.map((interval, i) => {
    const idx = (rootIdx + interval) % 12;
    const noteName = NOTE_NAMES[idx];
    const displayName = useFlatKey && FLAT_NAMES[noteName] ? FLAT_NAMES[noteName] : noteName;
    return displayName + types[i];
  });
}

/** コード名からローマ数字表記を取得 */
export function toRomanNumeral(
  chord: string,
  key: string,
  scale: "major" | "minor"
): string {
  if (chord === "N") return "-";

  const rootMatch = chord.match(/^([A-G][#b]?)/);
  if (!rootMatch) return "?";

  const chordRoot = rootMatch[1];
  const keyIdx = noteIndex(key);
  const chordIdx = noteIndex(chordRoot);
  if (keyIdx === -1 || chordIdx === -1) return "?";

  const interval = (chordIdx - keyIdx + 12) % 12;
  const intervals = scale === "major" ? MAJOR_DIATONIC_INTERVALS : MINOR_DIATONIC_INTERVALS;
  const romans = scale === "major" ? MAJOR_ROMAN : MINOR_ROMAN;

  const degreeIdx = intervals.indexOf(interval);
  if (degreeIdx !== -1) return romans[degreeIdx];

  return "?";
}

/** コード名がダイアトニックかどうか判定 */
export function isDiatonic(
  chord: string,
  key: string,
  scale: "major" | "minor"
): boolean {
  const diatonic = getDiatonicChords(key, scale);
  const rootMatch = chord.match(/^([A-G][#b]?m?)/);
  if (!rootMatch) return false;
  return diatonic.some((d) => chord.startsWith(d) || d === rootMatch[1]);
}
