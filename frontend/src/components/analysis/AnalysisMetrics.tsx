import { Music, Activity, Gauge, Hash } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnalysisMetadata } from "@/types/analysis";

interface AnalysisMetricsProps {
  metadata: AnalysisMetadata;
  chordCount: number;
  beatCount: number;
}

interface MetricCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  sublabel?: string;
}

/** 個別メトリクスカード */
function MetricCard({ icon: Icon, label, value, sublabel }: MetricCardProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border p-4",
        "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
          "bg-violet-100 text-violet-600",
          "dark:bg-violet-950 dark:text-violet-400"
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-500">
          {label}
        </p>
        <p className="truncate text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          {value}
        </p>
        {sublabel && (
          <p className="text-xs text-zinc-400 dark:text-zinc-600">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
}

/** 解析結果のメトリクス概要（Key, BPM, ビート数, コード数） */
export function AnalysisMetrics({
  metadata,
  chordCount,
  beatCount,
}: AnalysisMetricsProps) {
  const keyDisplay = `${metadata.key} ${metadata.scale === "major" ? "Major" : "Minor"}`;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <MetricCard
        icon={Music}
        label="Key"
        value={keyDisplay}
        sublabel={metadata.time_signature}
      />
      <MetricCard
        icon={Gauge}
        label="BPM"
        value={Math.round(metadata.bpm)}
      />
      <MetricCard
        icon={Activity}
        label="Beats"
        value={beatCount}
      />
      <MetricCard
        icon={Hash}
        label="Chords"
        value={chordCount}
      />
    </div>
  );
}
