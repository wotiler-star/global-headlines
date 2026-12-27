"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import { articleUiCopy } from "@/i18n/articleUiCopy";

type ServedAd = {
  creativeId: number;
  campaignId: number;
  title: string;
  description: string;
  imageUrl: string | null;
  targetUrl: string;
  ctaText: string;
  deliveryId: number;
};

/**
 * 广告位：挂载时从 /api/ads/serve 拉取一条按 locale/category 定向匹配的真实广告，
 * 服务端已记录曝光并扣费；点击带 deliveryId 回传走 CPC 计费。
 * 无匹配广告时降级为自有「流量变现计划」推广位。
 */
export default function AdSlot({
  articleId,
  locale,
  category,
}: {
  articleId?: string;
  locale?: string;
  category?: string;
}) {
  const [ad, setAd] = useState<ServedAd | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [clicking, setClicking] = useState(false);
  const fired = useRef(false);
  const ui = articleUiCopy[(locale && isLocale(locale) ? locale : "zh") as Locale];

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const q = new URLSearchParams();
    if (articleId) q.set("articleId", articleId);
    if (locale) q.set("locale", locale);
    if (category) q.set("category", category);
    fetch(`/api/ads/serve?${q.toString()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { ad: null }))
      .then((j) => { if (j?.ad) setAd(j.ad as ServedAd); })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [articleId, locale, category]);

  const click = useCallback(() => {
    if (!ad || clicking) return;
    setClicking(true);
    fetch("/api/ads/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "click", deliveryId: ad.deliveryId, articleId }),
    })
      .catch(() => {})
      .finally(() => setClicking(false));
    window.open(ad.targetUrl, "_blank", "noopener,noreferrer");
  }, [ad, clicking, articleId]);

  // 尚未加载完成：渲染占位避免布局跳动
  if (!loaded) return <div className="ad-slot ad-slot-loading" aria-hidden="true" />;

  // 有投放广告
  if (ad) {
    return (
      <div className="ad-slot" role="complementary" aria-label="advertisement">
        <div className="ad-slot-tag">{ui.adLabel}</div>
        <div className="ad-slot-body">
          {ad.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ad-creative-img" src={ad.imageUrl} alt={ad.title} loading="lazy" />
          )}
          <div className="ad-creative-text">
            <b>{ad.title}</b>
            {ad.description && <span>{ad.description}</span>}
          </div>
        </div>
        <button type="button" className="ad-slot-cta" onClick={click} disabled={clicking}>
          {ad.ctaText || ui.adCta}
        </button>
      </div>
    );
  }

  // 无投放：自有推广位（原兜底）
  return (
    <div className="ad-slot" role="complementary" aria-label="advertisement">
      <div className="ad-slot-tag">{ui.adLabel}</div>
      <div className="ad-slot-body">
        <b>{ui.promoTitle}</b>
        <span>{ui.promoDesc}</span>
      </div>
    </div>
  );
}
