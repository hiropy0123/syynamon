"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./ThemeToggle";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/analyze", label: "Analyze" },
  { href: "/history", label: "History" },
] as const;

/** アンバーの波形グリフロゴ */
function LogoGlyph() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
      className="text-accent"
    >
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <line x1="3" y1="7" x2="3" y2="13" />
        <line x1="7" y1="4" x2="7" y2="16" />
        <line x1="11" y1="8" x2="11" y2="12" />
        <line x1="15" y1="5" x2="15" y2="15" />
        <line x1="19" y1="9" x2="19" y2="11" />
      </g>
    </svg>
  );
}

/** アプリヘッダー - ロゴ、ナビゲーション、テーマ切替 */
export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-hairline bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* ロゴ */}
        <Link href="/" className="flex items-center gap-2.5">
          <LogoGlyph />
          <span className="text-[15px] font-semibold tracking-[0.14em] text-ink">
            SYYNAMON
          </span>
        </Link>

        {/* ナビゲーション */}
        <nav className="flex h-14 items-center gap-1">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex h-14 items-center border-b-2 px-3 text-[13px] font-medium transition-colors duration-150",
                  isActive
                    ? "border-accent text-ink"
                    : "border-transparent text-ink-secondary hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}

          <div className="ml-2 border-l border-hairline pl-2">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}
