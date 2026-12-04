"use client";
// components/ThemeToggle.jsx — compact round toggle for the nav pill.
// Static HTML is always dark, so the first (hydration) render assumes dark.
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useIsClient } from "../hooks/useIsClient";

const ICON = "absolute size-4 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none";

export default function ThemeToggle({ className = "" }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useIsClient();
  const isDark = mounted ? resolvedTheme !== "light" : true;

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`relative flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/[.05] hover:text-foreground dark:hover:bg-white/[.08] ${className}`}
    >
      <Sun aria-hidden="true" className={`${ICON} ${isDark ? "rotate-90 scale-0 opacity-0" : ""}`} />
      <Moon aria-hidden="true" className={`${ICON} ${isDark ? "" : "-rotate-90 scale-0 opacity-0"}`} />
    </button>
  );
}
