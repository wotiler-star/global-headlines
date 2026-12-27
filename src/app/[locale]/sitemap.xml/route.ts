import { isLocale, Locale } from "@/i18n/config";
import { INDEXABLE_LOCALES, isIndexableLocale } from "@/lib/localeTiers";
import { buildLocaleSitemap, serializeUrlset } from "@/lib/sitemapData";

// 单语种 sitemap 分片。force-static + generateStaticParams 让 23 个分片在 build 期
// 预渲染成静态文件，运行时零计算；路由路径 /<locale>/sitemap.xml 带 .xml 后缀，
// middleware 的 PUBLIC 正则会直接放行，不会被当成语种段误重定向。
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return INDEXABLE_LOCALES.map((locale) => ({ locale }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale) || !isIndexableLocale(locale)) return new Response("Not Found", { status: 404 });
  const entries = await buildLocaleSitemap(locale as Locale);
  const xml = serializeUrlset(entries);
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
