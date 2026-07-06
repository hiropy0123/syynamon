/** アプリフッター */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-hairline">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-1 px-4 py-6 sm:px-6 lg:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">
          Syynamon — AI Chord Analyzer
        </p>
        <p className="text-xs text-ink-muted">
          &copy; {year} Syynamon. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
