import { cn } from "@/lib/utils";
import { MicroLabel } from "./MicroLabel";

interface StatTileProps {
  label: string;
  value: string | number;
  sublabel?: string;
  className?: string;
}

/** マイクロラベル + モノスペース大数値のスタットタイル */
export function StatTile({ label, value, sublabel, className }: StatTileProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-hairline bg-surface p-4",
        className
      )}
    >
      <MicroLabel>{label}</MicroLabel>
      <p className="mt-1 truncate font-mono text-2xl font-semibold tabular-nums text-ink">
        {value}
      </p>
      {sublabel && (
        <p className="mt-0.5 font-mono text-xs text-ink-muted">{sublabel}</p>
      )}
    </div>
  );
}
