// seoTools.ts — 动态 SEO 产物生成（news-sitemap.xml / llms.txt / llms-full.txt）。
// 与 scripts/gen-news-sitemap.mjs 同源逻辑，但改为请求时实时读取 volume 里的
// data/articles.json（在容器内即 /app/data/articles.json，由 reset-to-editorial.mjs 维护），
// 不依赖 Next 静态文件服务（生产态不会提供运行期新写入的 public/ 文件）。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { locales, NEW_LOCALES } from "@/i18n/config";
import { CORE_LOCALES, INDEXABLE_LOCALES, isIndexableLocale } from "@/lib/localeTiers";
import { articleBaseId } from "@/lib/site";
import { buildTagIndex, indexableTags, loadTagSourceArticles } from "@/lib/tags";
import { loadTopics, topicHref } from "@/lib/topics";

const SITE_URL = (process.env.SITE_URL || "https://starteday.com").replace(/\/$/, "");
const SITE_NAME = "starteday";
const WINDOW_HOURS = 48;
const MAX_URLS = 1000;

type Article = {
  id?: string;
  locale?: string;
  title?: string;
  publishedAt?: number | string;
  summary?: string;
  category?: string;
  tags?: string[];
  cover?: string;
  images?: string[];
};

function loadArticles(): Article[] {
  try {
    const DATA = join(process.cwd(), "data", "articles.json");
    const raw = JSON.parse(readFileSync(DATA, "utf8"));
    return Array.isArray(raw) ? raw : (raw.articles as Article[]) || [];
  } catch {
    return [];
  }
}

function esc(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// 纯文本索引里的一行：压掉换行与 Markdown 结构符，避免破坏列表
function flat(s = "") {
  return String(s).replace(/[\r\n\t]+/g, " ").replace(/[\[\]]/g, "").replace(/\s{2,}/g, " ").trim();
}

function articleUrl(a: Article) {
  return `${SITE_URL}/${a.locale}/article/${a.id}`;
}

function validArticles(): Article[] {
  return loadArticles()
    .filter((a) => a && a.id && a.title && a.locale && (locales as readonly string[]).includes(a.locale))
    .sort((a, b) => Number(b.publishedAt || 0) - Number(a.publishedAt || 0));
}

// Google News sitemap 只能列「应被索引」的文章：未翻译的英文复读页在文章页
// 已输出 noindex，若仍推给 Google News 会浪费抓取预算并强化重复内容信号。
// 与 translationSeo.isEnglishClone 同一判定口径（clone 语种 + rss-orig-* +
// 标题/摘要与英文版逐字相同），译文补齐后自动恢复分发。
function indexableArticles(): Article[] {
  const all = validArticles();
  const en = new Map(
    all.filter((a) => a.locale === "en" && a.id?.startsWith("rss-orig-"))
      .map((a) => [articleBaseId(a.id as string), a])
  );
  return all.filter((a) => {
    // 观察暂停层 noindex，不进任何机器可读清单 / sitemap
    if (!isIndexableLocale(a.locale as string)) return false;
    if (!a.id?.startsWith("rss-orig-") || !(NEW_LOCALES as readonly string[]).includes(a.locale as string)) return true;
    const enA = en.get(articleBaseId(a.id));
    return !(enA && enA.title === a.title && enA.summary === a.summary);
  });
}

// GEO：把「能被 AI 引擎直接摘取并引用」的站点事实写成固定段落，
// llms.txt 与 llms-full.txt 共用，避免两处口径漂移。
const SITE_FACTS = `- 名称：starteday（品牌名不翻译）；规范域：${SITE_URL}
- 语种：16 个可索引语种（zh/zh-Hant/en/ja/ko/es/fr/de/it/pt/tr/ru/uk/ar/hi/id）；马来语、菲律宾语、越南语、泰语、缅甸语、孟加拉语、乌尔都语 7 个观察语种页面可访问但标记 noindex，不纳入 sitemap 与 hreflang
- 内容：以可追溯原始报道为基础，做事实核对、结构化重写与多语种本地化改写；核心语种持续补充本地案例、本地来源与适用边界
- 结构化数据：文章页以 NewsArticle 标注 citation / isBasedOn，并提供 BreadcrumbList 与 ItemList
- 配图：每篇配真实照片，许可为 CC BY / CC BY-SA / CC0 / 公有领域，文内逐张列出作者与许可；不使用 AI 生成图片
- 引用格式：starteday. (年份). 文章标题. starteday. ${SITE_URL}/<语种>/article/<文章 id>
- 使用许可：非商业引用与摘录欢迎，须注明来源与原文链接；整篇转载或商业使用请先通过站内消息联系编辑部
- 内容边界：选题避开政治、军事、宗教、种族与儿童相关议题
- 更新与真实性：按批次发布，publishedAt 与 lastmod 均为真实时间，不伪造日期或冒充每日更新`;

// GEO 实体索引：以「主题实体」为主（稳定 slug × 23 语种，完整 hreflang 按真实译本声明），
// 标签实体为辅（与 sitemap / generateStaticParams 同一判定，slug 不会漂移成死链）。
function buildEntityIndex(): string {
  const lines: string[] = [];
  for (const t of loadTopics()) {
    const present = (CORE_LOCALES as readonly string[]).filter((l) => !!t.articles[l as keyof typeof t.articles]);
    if (!present.length) continue;
    const day = t.publishedAt ? new Date(t.publishedAt).toISOString().slice(0, 10) : "—";
    lines.push(
      `- [${t.slug}](${SITE_URL}${topicHref("zh", t.slug)}): ${present.length} 个核心语种版本 · ${day} · ${t.category} · 主题实体档案`,
    );
  }
  for (const l of INDEXABLE_LOCALES) {
    const idx = buildTagIndex(loadTagSourceArticles(l));
    for (const e of indexableTags(idx).slice(0, 3)) {
      lines.push(
        `- [${l} · #${flat(e.tag)}](${SITE_URL}/${l}/tag/${encodeURIComponent(e.slug)}): ${e.articles.length} 篇报道 · 标签实体档案`,
      );
    }
  }
  return lines.join("\n") || "- （暂无实体档案）";
}

// 请求时生成，避免模块加载期固化成常量导致新批次上线后索引陈旧。
function entitySection(): string {
  return `## 实体与话题档案（可引用入口）

每个主题档案页声明 \`Thing\` / \`CollectionPage\` / \`ItemList\` 结构化数据，列出同一主题在各语种的独立原创稿、发布日期与栏目；标签档案页另给出报道统计。

${buildEntityIndex()}`;
}

export function buildNewsSitemap(): string {
  const cutoff = Date.now() - WINDOW_HOURS * 3600 * 1000;
  const all = indexableArticles();
  const recent = all
    .filter((a) => Number(a.publishedAt || 0) >= cutoff)
    .slice(0, MAX_URLS);

  // 发稿空窗（48h 内无新稿）时降级为普通 urlset，列最近真实文章 + 真实 lastmod。
  // 原因：空 <urlset> 会被 GSC 判「无法抓取 / 类型未知」且不会自动重试；
  // 降级后的普通 urlset 是合法 sitemap，GSC 能识别类型并统计到网页。
  // 刻意不把旧稿塞进 news:news 扩展——那等于谎报新闻发布时间，违反 Google News 规范。
  // 恢复发稿后自动切回标准 news sitemap，端点与提交记录都不用改。
  if (recent.length === 0) {
    const fallback = all.slice(0, 50);
    const lines = fallback
      .map((a) => {
        const lm = new Date(Number(a.publishedAt)).toISOString().slice(0, 10);
        return `  <url>\n    <loc>${esc(articleUrl(a))}</loc>\n    <lastmod>${lm}</lastmod>\n  </url>`;
      })
      .join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${lines}
</urlset>
`;
  }

  const urls = recent
    .map((a) => {
      const loc = articleUrl(a);
      const date = new Date(Number(a.publishedAt)).toISOString().replace(/\.\d{3}Z$/, "Z");
      return `  <url>
    <loc>${esc(loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>${esc(SITE_NAME)}</news:name>
        <news:language>${esc(a.locale as string)}</news:language>
      </news:publication>
      <news:publication_date>${date}</news:publication_date>
      <news:title>${esc(a.title as string)}</news:title>
    </news:news>
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>
`;
}

// Google 图片搜索专用 sitemap：每个可索引文章页挂其真实 Wikimedia 配图。
// 本站每篇 3 张图（cover + fig1 + fig2），此前只在页面 ImageObject JSON-LD 里声明，
// 没有 image sitemap → Google Images 主要靠此入口发现图片。属纯增量、不改现有逻辑。
// 与 news-sitemap 共用 indexableArticles()：未翻译的英文复读页不推，避免重复图片信号。
export function buildImageSitemap(): string {
  const articles = indexableArticles();
  const urls = articles
    .map((a) => {
      const imgs = [...new Set([...(a.images || []), a.cover].filter(Boolean))] as string[];
      if (!imgs.length) return "";
      const imageTags = imgs
        .map((src) => {
          const absolute = src.startsWith("http") ? src : `${SITE_URL}${src}`;
          return `    <image:image>
      <image:loc>${esc(absolute)}</image:loc>
      <image:title>${esc(a.title as string)}</image:title>
    </image:image>`;
        })
        .join("\n");
      const ts = Number(a.publishedAt || 0);
      const lm = ts > 0 && !Number.isNaN(new Date(ts).getTime())
        ? new Date(ts).toISOString().slice(0, 10)
        : "";
      return `  <url>
    <loc>${esc(articleUrl(a))}</loc>
${lm ? `    <lastmod>${lm}</lastmod>\n` : ""}${imageTags}
  </url>`;
    })
    .filter(Boolean)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`;
}

export function buildLlmsTxt(): string {
  const homeLinks = INDEXABLE_LOCALES
    .map((l) => `- [${l} 首页](${SITE_URL}/${l}): starteday ${l} 语首页`)
    .join("\n");
  // GEO：llms.txt 是给 AI 引擎的可引用索引，必须用 indexableArticles() 排除
  // noindex 的英文复读页（克隆语种 bn/fil/ms/my/th/ur/vi 等）。否则 AI 会把
  // 与英文逐字相同的重复内容当作独立原创来源，稀释本站引用质量。
  const latest = indexableArticles()
    .slice(0, 30)
    .map((a) => `- [${flat(a.title)}](${articleUrl(a)}): ${flat(a.summary || "").slice(0, 110)}`)
    .join("\n");

  return `# ${SITE_NAME}

> starteday 是一个覆盖 16 个可索引语种的原创科技与科学资讯站（另有 7 个观察语种页面可访问但 noindex）。内容以可追溯原始报道为基础做事实核对、结构化重写与多语种本地化改写，配图来自 Wikimedia Commons 并在文内标注作者与许可。

## 站点事实（可直接引用）

${SITE_FACTS}

## 语言入口

${homeLinks}

## 关于与引用规范

引用、转载或用于研究时，请先阅读各语种的关于页：其中给出规范引用格式、图片许可与署名政策、纠错渠道，是稳定的可引用入口。

${INDEXABLE_LOCALES.map((l) => `- [${l} 关于与引用](${SITE_URL}/${l}/about)`).join("\n")}

## 机器可读入口

- [llms.txt 全量文章索引](${SITE_URL}/llms-full.txt)
- [humans.txt](${SITE_URL}/humans.txt)
- [RSS](${SITE_URL}/rss.xml)
- [Atom](${SITE_URL}/atom.xml)
- [Sitemap](${SITE_URL}/sitemap.xml)
- [完整页面清单（扁平 urlset）](${SITE_URL}/sitemap-all.xml)
- [Google News Sitemap](${SITE_URL}/news-sitemap.xml)
- [Image Sitemap](${SITE_URL}/image-sitemap.xml)

${entitySection()}

## 最新文章

${latest}
`;
}

// llms-full.txt（llmstxt.org 约定）：全量文章的纯文本索引，供 AI 搜索 / 语言模型
// 建立可引用索引。按语种分组，每行给出标题、绝对链接、发布日期、栏目与摘要。
export function buildLlmsFullTxt(): string {
  // 与 news-sitemap / image-sitemap 同口径：只列应被索引的原创稿，排除克隆语种的
  // 英文复读页。这类页在文章页已输出 noindex，若进 llms-full.txt，AI 引擎会把
  // 224+ 篇重复正文误算成独立来源，损害「原创多语种」实体信号。
  const all = indexableArticles();
  const groups = INDEXABLE_LOCALES
    .map((l) => {
      const rows = all.filter((a) => a.locale === l);
      const lines = rows
        .map((a) => {
          const ts = Number(a.publishedAt || 0);
          const date = Number.isFinite(ts) && ts > 0 ? new Date(ts).toISOString().slice(0, 10) : "";
          const bits = [date, a.category, flat(a.summary || "")].filter(Boolean);
          return `- [${flat(a.title)}](${articleUrl(a)})${bits.length ? ` — ${bits.join(" · ")}` : ""}`;
        })
        .join("\n");
      return `### ${l}（${rows.length} 篇）\n\n${lines || "- （暂无文章）"}`;
    })
    .join("\n\n");

  return `# ${SITE_NAME} — 全量文章索引（llms-full.txt）

> 本文件是 ${SITE_URL}/llms.txt 的完整版，列出全部 ${all.length} 篇原创文章的标题、绝对链接、发布日期、栏目与摘要，供 AI 搜索与语言模型建立可引用索引。正文与图片署名以文章页为准；图片各自遵循其 Commons 原始 CC 许可。规范引用格式见 ${SITE_URL}/<语种>/about。

## 站点事实（可直接引用）

${SITE_FACTS}

${entitySection()}

## 全部文章（${all.length} 篇）

${groups}
`;
}
