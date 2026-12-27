"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SdButton } from "./ui";
import { isLocale, type Locale } from "@/i18n/config";
import { articleUiCopy } from "@/i18n/articleUiCopy";

const KEY = "gh_read_size";
const SIZES = ["s", "m", "l"] as const;
type Size = (typeof SIZES)[number];

// 正文字号调节：切换 <html data-reading>，CSS 分级缩放 .article-body。
export default function ReadingSize() {
  const pathname = usePathname() || "/";
  const seg = pathname.split("/")[1] || "zh";
  const loc = (isLocale(seg) ? seg : "zh") as Locale;
  const ui = articleUiCopy[loc];
  const [size, setSize] = useState<Size>("m");
  useEffect(() => {
    try {
      const t = localStorage.getItem(KEY);
      if (t && (SIZES as readonly string[]).includes(t)) setSize(t as Size);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.setAttribute("data-reading", size);
    try {
      localStorage.setItem(KEY, size);
    } catch {}
  }, [size]);
  return (
    <div className="read-size" role="group" aria-label={ui.readSize}>
      <span className="rs-label">Aa</span>
      {SIZES.map((s) => (
        <SdButton
          key={s}
          type="button"
          variant={size === s ? "primary" : "dim"}
          onClick={() => setSize(s)}
          aria-pressed={size === s}
          aria-label={s === "s" ? ui.sizeS : s === "l" ? ui.sizeL : ui.sizeM}
        >
          {s === "s" ? "A-" : s === "l" ? "A+" : "A"}
        </SdButton>
      ))}
    </div>
  );
}
