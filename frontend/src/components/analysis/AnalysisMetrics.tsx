import { StatTile } from "@/components/ui/StatTile";
import type { AnalysisMetadata } from "@/types/analysis";

interface AnalysisMetricsProps {
  metadata: AnalysisMetadata;
  chordCount: number;
  beatCount: number;
}

/** 解析結果のメトリクス概要(Key, BPM, ビート数, コード数) */
export function AnalysisMetrics({
  metadata,
  chordCount,
  beatCount,
}: AnalysisMetricsProps) {
  const keyDisplay = `${metadata.key} ${metadata.scale === "major" ? "Major" : "Minor"}`;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatTile
        label="Key"
        value={keyDisplay}
        sublabel={metadata.time_signature}
      />
      <StatTile label="BPM" value={Math.round(metadata.bpm)} />
      <StatTile label="Beats" value={beatCount} />
      <StatTile label="Chords" value={chordCount} />
    </div>
  );
}
