import { cn } from "@/lib/utils";

/** アプリフッター */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className={cn(
        "w-full border-t border-zinc-200 bg-zinc-50",
        "dark:border-zinc-800 dark:bg-zinc-950"
      )}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-1 px-4 py-6 sm:px-6 lg:px-8">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Syynamon - AI Chord Analyzer
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          &copy; {year} Syynamon. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
