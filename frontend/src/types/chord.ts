/** コード関連の型定義 */

/** コードセグメント */
export interface ChordSegment {
  chord: string;
  start_time: number;
  end_time: number;
  confidence: number;
  beat_position?: number;
  roman_numeral?: string;
}

/** LLM 補正候補 */
export interface LLMCorrection {
  position: number;
  original_chord: string;
  suggested_chord: string;
  confidence: number;
  reasoning: string;
  music_theory_rule: string;
  alternatives?: string[];
  applied: boolean;
}

/** 編集アクション（Undo/Redo 用） */
export interface EditAction {
  type: "chord_edit";
  index: number;
  before: string;
  after: string;
}
