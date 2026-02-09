"use client";

import { useEffect } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";

const themes = [
  { value: "light", icon: Sun, label: "ライトモード" },
  { value: "dark", icon: Moon, label: "ダークモード" },
  { value: "system", icon: Monitor, label: "システム設定" },
] as const;

/** テーマ切替ボタン（light / dark / system） */
export function ThemeToggle() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);

  /** テーマを順番に切り替え: light -> dark -> system -> light */
  function cycleTheme() {
    const order: Array<"light" | "dark" | "system"> = [
      "light",
      "dark",
      "system",
    ];
    const currentIndex = order.indexOf(theme);
    const next = order[(currentIndex + 1) % order.length];
    setTheme(next);
  }

  /** DOM にテーマクラスを適用 */
  useEffect(() => {
    const root = document.documentElement;

    if (theme === "system") {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      root.classList.toggle("dark", prefersDark);
    } else {
      root.classList.toggle("dark", theme === "dark");
    }
  }, [theme]);

  /** system テーマ時の OS 設定変更を監視 */
  useEffect(() => {
    if (theme !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      document.documentElement.classList.toggle("dark", e.matches);
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, [theme]);

  const current = themes.find((t) => t.value === theme)!;
  const Icon = current.icon;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md p-2 text-sm transition-colors",
        "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
        "dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
      )}
      aria-label={`テーマ切替: 現在 ${current.label}`}
      title={current.label}
    >
      <Icon className="h-4 w-4" />
      <span className="sr-only">{current.label}</span>
    </button>
  );
}
