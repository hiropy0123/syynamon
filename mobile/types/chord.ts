import type { LyricSegment } from "./lyrics";

/** コードセグメント（バックエンド ChordSegmentSchema と一致） */
export interface ChordSegment {
  chord: string;
  start_time: number;
  end_time: number;
  confidence: number;
}

/** 楽曲構造セグメント */
export interface StructureSegment {
  label: "Intro" | "Verse" | "Chorus" | "Bridge" | "Outro" | string;
  start_time: number;
  end_time: number;
}

/** 音声メタデータ */
export interface AudioMetadata {
  filename: string;
  duration_seconds: number;
  sample_rate: number;
  key: string;
  scale: "major" | "minor";
  bpm: number;
  time_signature: string;
}

/** 解析確信度メトリクス */
export interface ConfidenceMetrics {
  overall: number;
  chord_accuracy: number;
  beat_accuracy: number;
  key_confidence: number;
}

/** 解析結果（GET /api/results/{job_id} レスポンス） */
export interface AnalysisResult {
  id: string;
  status: string;
  created_at: string;
  metadata: AudioMetadata;
  chords: ChordSegment[];
  beats: number[];
  downbeats: number[];
  lyrics: LyricSegment[] | null;
  structure: StructureSegment[] | null;
  confidence: ConfidenceMetrics;
}

// LyricSegment は lyrics.ts で定義し、ここで再 export
export type { LyricSegment } from "./lyrics";
