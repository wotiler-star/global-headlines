import { locales } from "@/i18n/config";
import { buildLocaleSitemap, serializeUrlset, type SitemapEntry } from "@/lib/sitemapData";

// 扁平全量 sitemap：把 23 个语种分片合并为一个 <urlset>，供 GSC 直接统计「已发现的网页」。
// 索引型 /sitemap.xml 只有 <sitemap> 指针、零条 <url>，GSC 该行长期显示 0 属统计特性；
// 本路由给出可计数的 urlset，并在索引与 robots 中声明。
// 刻意不带 xhtml:link：hreflang 已在各语种分片完整声明，扁平版重复会造出 8MB 文件。
export const dynamic = "force-static";

export async function GET() {
  const groups = await Promise.all(locales.map((locale) => buildLocaleSitemap(locale)));
  const seen = new Set<string>();
  const entries: SitemapEntry[] = [];
  for (const group of groups) {
    for (const e of group) {
      if (seen.has(e.url)) continue;
      seen.add(e.url);
      entries.push({
        url: e.url,
        lastModified: e.lastModified,
        changeFrequency: e.changeFrequency,
        priority: e.priority,
      });
    }
  }
  const xml = serializeUrlset(entries);
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "Content-Length": String(Buffer.byteLength(xml, "utf8")),
    },
  });
}
