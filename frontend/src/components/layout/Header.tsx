import Link from "next/link";
import { Music } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/analyze", label: "Analyze" },
  { href: "/history", label: "History" },
] as const;

/** アプリヘッダー - ロゴ、ナビゲーション、テーマ切替 */
export function Header() {
  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full",
        "border-b border-zinc-200 bg-white/80 backdrop-blur-md",
        "dark:border-zinc-800 dark:bg-zinc-950/80"
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* ロゴ */}
        <Link href="/" className="flex items-center gap-2">
          <Music className="h-6 w-6 text-violet-600 dark:text-violet-400" />
          <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Syynamon
          </span>
        </Link>

        {/* ナビゲーション */}
        <nav className="flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                "dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
              )}
            >
              {link.label}
            </Link>
          ))}

          <div className="ml-2 border-l border-zinc-200 pl-2 dark:border-zinc-800">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}
