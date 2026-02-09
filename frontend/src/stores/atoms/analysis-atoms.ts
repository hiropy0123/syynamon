/** 解析結果の Jotai アトム */

import { atom } from "jotai";
import type { ChordSegment, LLMCorrection, EditAction } from "@/types/chord";
import type { LyricSegment } from "@/types/lyrics";
import type { StructureSegment, AnalysisMetadata } from "@/types/analysis";

/** コード進行（編集可能） */
export const chordsAtom = atom<ChordSegment[]>([]);

/** 歌詞セグメント */
export const lyricsAtom = atom<LyricSegment[]>([]);

/** 楽曲構造セグメント */
export const structureAtom = atom<StructureSegment[]>([]);

/** 解析メタデータ */
export const metadataAtom = atom<AnalysisMetadata | null>(null);

/** LLM 補正候補 */
export const llmCorrectionsAtom = atom<LLMCorrection[]>([]);

/** 編集履歴（Undo/Redo 用） */
export const editHistoryAtom = atom<EditAction[]>([]);

/** 音声ファイル URL */
export const audioUrlAtom = atom<string | null>(null);

/** ビート位置（秒） */
export const beatsAtom = atom<number[]>([]);
