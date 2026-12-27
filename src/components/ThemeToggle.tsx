"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { articleUiCopy } from "@/i18n/articleUiCopy";

// 暗色模式切换：localStorage 持久化，初始值在 layout 内联防闪烁脚本里已设好。
export default function ThemeToggle() {
  const pathname = usePathname() || "/";
  const seg = pathname.split("/")[1] || "zh";
  const loc = (isLocale(seg) ? seg : "zh") as Locale;
  const ui = articleUiCopy[loc];
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const cur = (document.documentElement.dataset.theme as "light" | "dark") || "light";
    setTheme(cur);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("sd_theme", next);
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label="Toggle dark mode"
      title={theme === "dark" ? ui.themeLight : ui.themeDark}
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
