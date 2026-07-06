import { cn } from "@/lib/utils";

interface MicroLabelProps {
  children: React.ReactNode;
  className?: string;
}

/** 計測器風の大文字マイクロラベル(KEY / BPM / CONF など) */
export function MicroLabel({ children, className }: MicroLabelProps) {
  return (
    <span
      className={cn(
        "font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted",
        className
      )}
    >
      {children}
    </span>
  );
}
