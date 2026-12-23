"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { AppTheme, applyAtomicTheme, getActiveTheme } from "@/lib/theme";

/**
 * Isolated leaf toggle so flipping theme never re-renders DashboardClient.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<AppTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setTheme(getActiveTheme());
    sync();
    setMounted(true);

    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<AppTheme>).detail;
      if (detail === "light" || detail === "dark") {
        setTheme(detail);
      } else {
        sync();
      }
    };
    window.addEventListener("robqtech:theme-change", onThemeChange);
    return () => {
      window.removeEventListener("robqtech:theme-change", onThemeChange);
    };
  }, []);

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={() => applyAtomicTheme(isDark ? "light" : "dark")}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" strokeWidth={1.75} />
      ) : (
        <Moon className="h-4 w-4" strokeWidth={1.75} />
      )}
    </button>
  );
}
