import { NextResponse } from "next/server";
import { buildImageSitemap } from "@/lib/seoTools";

// Google 图片搜索专用 sitemap：请求时实时读取 volume 里的 articles.json。
// 用 route handler 而非静态 public 文件——Next 生产态不会提供运行期新写入的
// public/ 资源，且静态文件会被 [locale] 动态段误吞导致 500（与 news-sitemap 同理）。
export const dynamic = "force-dynamic";

export async function GET() {
  const xml = buildImageSitemap();
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=600",
    },
  });
}
