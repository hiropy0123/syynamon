/** 解析結果に関する型定義 */

import type { ChordSegment, LLMCorrection } from "./chord";
import type { LyricSegment } from "./lyrics";

/** 解析メタデータ */
export interface AnalysisMetadata {
  filename: string;
  duration_seconds: number;
  sample_rate: number;
  key: string;
  scale: "major" | "minor";
  bpm: number;
  time_signature: string;
}

/** 解析結果 */
export interface AnalysisResult {
  id: string;
  status: "queued" | "processing" | "completed" | "failed";
  created_at: string;
  metadata: AnalysisMetadata;
  chords: ChordSegment[];
  beats: number[];
  downbeats: number[];
  lyrics?: LyricSegment[];
  structure?: StructureSegment[];
  confidence: ConfidenceInfo;
}

/** 確信度情報 */
export interface ConfidenceInfo {
  overall: number;
  chord_accuracy: number;
  beat_accuracy: number;
  key_confidence: number;
}

/** 楽曲構造セグメント */
export interface StructureSegment {
  label: string;
  section_number: number;
  start_time: number;
  end_time: number;
  chord_pattern?: string;
  confidence: number;
}

/** LLM 補正結果 */
export interface LLMCorrectionResult {
  enharmonic?: {
    key: string;
    corrections: Array<{
      position: number;
      original: string;
      corrected: string;
      reason: string;
    }>;
  };
  correction: {
    analysis_summary: string;
    corrections: LLMCorrection[];
    overall_progression_quality: number;
  };
  provider_used?: string;
}

/** 楽曲構造推定結果 */
export interface StructureDetectionResult {
  segments: StructureSegment[];
  form_summary: string;
}
