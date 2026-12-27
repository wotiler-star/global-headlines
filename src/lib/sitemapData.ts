// sitemap 分片数据源：单语种 URL 集合 + XML 序列化。
// 由 sitemap.xml/route.ts（索引）与 [locale]/sitemap.xml/route.ts（分片）共用，
// 保证索引与分片不会因两处实现漂移。逻辑逐行来自原 app/sitemap.ts（2026-12-08 拆分前）。
import { categories, Locale, hasCategoryPage } from "@/i18n/config";
import { getArticles } from "@/data/newsSource";
import { absUrl, buildSitemapAlternates, buildSitemapArticleAlternates } from "@/lib/site";
import { buildTagIndex, indexableTags, loadTagSourceArticles } from "@/lib/tags";
import { loadTopics } from "@/lib/topics";
import { articleBaseId } from "@/lib/site";
import { isCloneLocale } from "@/lib/translationSeo";
import { articleVersionMap } from "@/lib/articleVersions";
import { CORE_LOCALES, INDEXABLE_LOCALES, filterIndexableVersions, isIndexableLocale } from "@/lib/localeTiers";

export type SitemapEntry = {
  url: string;
  lastModified?: Date;
  changeFrequency?: string;
  priority?: number;
  alternates?: { languages?: Record<string, string> };
};

/**
 * 构建单个语种的 sitemap URL 集合。
 * 收录 canonical 指向自身的 URL：首页 / about / topic / 栏目 / tag / 文章。
 * 未翻译的英文复读页、空栏目不进 sitemap；lastModified 用真实发布时间。
 */
export async function buildLocaleSitemap(locale: Locale): Promise<SitemapEntry[]> {
  // 观察暂停层不进 sitemap（页面可访问但 noindex，避免向搜索引擎推广低价值表面）
  if (!isIndexableLocale(locale)) return [];
  const urls: SitemapEntry[] = [];
  const loc = locale;
  const home = buildSitemapAlternates(loc, "", INDEXABLE_LOCALES);

  const articleTimes = new Map<string, number>();
  const articleObjs = new Map<string, { id: string; title: string; summary: string }>();
  // 克隆语种的英文复读判定：预加载英文版标题/摘要映射（仅 clone 语种需要）。
  const enTitleSummary = isCloneLocale(loc)
    ? new Map((await getArticles("en" as Locale)).map((a) => [articleBaseId(a.id), `${a.title}||${a.summary}`]))
    : null;
  const isClone = (id: string, title: string, summary: string): boolean => {
    if (!enTitleSummary || !id.startsWith("rss-orig-")) return false;
    return enTitleSummary.get(articleBaseId(id)) === `${title}||${summary}`;
  };
  const baseArticles = await getArticles(loc);
  for (const a of baseArticles) {
    articleTimes.set(a.id, a.publishedAt || 0);
    articleObjs.set(a.id, a);
  }
  for (const c of categories) {
    for (const a of await getArticles(loc, c)) {
      articleTimes.set(a.id, a.publishedAt || 0);
      articleObjs.set(a.id, a);
    }
  }
  const times = [...articleTimes.values()].filter(Boolean);
  const latest = times.length ? new Date(Math.max(...times)) : undefined;

  urls.push({
    url: absUrl(loc, ""),
    lastModified: latest,
    changeFrequency: "daily",
    priority: 1,
    alternates: { languages: home.languages },
  });

  const aboutAlts = buildSitemapAlternates(loc, "/about", INDEXABLE_LOCALES);
  urls.push({
    url: absUrl(loc, "/about"),
    lastModified: latest,
    changeFrequency: "monthly",
    priority: 0.8,
    alternates: { languages: aboutAlts.languages },
  });

  // GEO 主题实体档案页：仅核心深度层 + 该主题真实存在的语种（与 topic 页 generateStaticParams 同口径）。
  for (const t of loadTopics()) {
    if (!(CORE_LOCALES as readonly Locale[]).includes(loc) || !t.articles[loc]) continue;
    const present = (CORE_LOCALES as readonly Locale[]).filter((l) => !!t.articles[l]);
    const topicAlts = buildSitemapAlternates(loc, `/topic/${t.slug}`, present);
    urls.push({
      url: absUrl(loc, `/topic/${t.slug}`),
      lastModified: t.publishedAt ? new Date(t.publishedAt) : latest,
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: { languages: topicAlts.languages },
    });
  }

  // 仅收录该语种确有内容的栏目（空栏目进 sitemap 会触发 thin/soft-404 负面信号）。
  const catsWithContent = new Set(baseArticles.map((a) => a.category));
  for (const c of categories) {
    if (c === "recommend" || !hasCategoryPage(c)) continue;
    if (!catsWithContent.has(c)) continue;
    const alts = buildSitemapAlternates(loc, `/category/${c}`, INDEXABLE_LOCALES);
    urls.push({
      url: absUrl(loc, `/category/${c}`),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.7,
      alternates: { languages: alts.languages },
    });
  }

  // 静态标签聚合页：标签无跨语种对应版本，不声明 alternates（避免错误 hreflang）。
  for (const e of indexableTags(buildTagIndex(loadTagSourceArticles(loc)))) {
    const ts = e.articles[0]?.publishedAt;
    urls.push({
      url: absUrl(loc, `/tag/${e.slug}`),
      lastModified: ts ? new Date(ts) : latest,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  for (const [id, ts] of articleTimes) {
    const obj = articleObjs.get(id);
    if (obj && isClone(id, obj.title, obj.summary)) continue;
    const alts = buildSitemapArticleAlternates(loc, id, filterIndexableVersions(articleVersionMap(id)));
    urls.push({
      url: absUrl(loc, `/article/${id}`),
      lastModified: ts ? new Date(ts) : latest,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: alts.languages },
    });
  }

  return urls;
}

/** XML 文本转义（URL 里可能出现 & / ' / " 等）。 */
export function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** 日期转 W3C Datetime（Google 接受 YYYY-MM-DD，比完整 ISO 更短）。 */
function w3cDate(d?: Date): string | null {
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

/** 把 URL 集合序列化为 sitemap urlset XML（含 xhtml:link hreflang）。 */
export function serializeUrlset(entries: SitemapEntry[]): string {
  const body = entries
    .map((e) => {
      const parts = [`<loc>${xmlEscape(e.url)}</loc>`];
      const lm = w3cDate(e.lastModified);
      if (lm) parts.push(`<lastmod>${lm}</lastmod>`);
      if (e.changeFrequency) parts.push(`<changefreq>${e.changeFrequency}</changefreq>`);
      if (e.priority !== undefined) parts.push(`<priority>${e.priority.toFixed(1)}</priority>`);
      const langs = e.alternates?.languages;
      if (langs) {
        for (const [lang, href] of Object.entries(langs)) {
          parts.push(
            `<xhtml:link rel="alternate" hreflang="${xmlEscape(lang)}" href="${xmlEscape(href)}"/>`
          );
        }
      }
      return `<url>${parts.join("")}</url>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${body}</urlset>`;
}
