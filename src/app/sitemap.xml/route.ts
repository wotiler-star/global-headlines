import { INDEXABLE_LOCALES } from "@/lib/localeTiers";
import { SITE_URL } from "@/lib/site";
import { xmlEscape } from "@/lib/sitemapData";

// 站点地图索引：只列 23 个语种分片，不再把 7 万条 xhtml:link 塞进单文件。
// 每片约 130 URL / 300KB，公网几秒可拉完，避免 AI 爬虫因 8.6MB / 25s 超时读不完。
export const dynamic = "force-static";

export function GET() {
  const entries = INDEXABLE_LOCALES
    .map((l) => `<sitemap><loc>${xmlEscape(`${SITE_URL}/${l}/sitemap.xml`)}</loc></sitemap>`)
    .join("");
  // 扁平全量 urlset：让 GSC 能直接统计已发现网页（索引型自身永远显示 0）。
  const flat = `<sitemap><loc>${xmlEscape(`${SITE_URL}/sitemap-all.xml`)}</loc></sitemap>`;
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${flat}${entries}</sitemapindex>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
