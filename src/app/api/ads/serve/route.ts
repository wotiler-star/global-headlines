import { NextRequest, NextResponse } from "next/server";
import { getDb, getArticleRow, getArticleOwner } from "@/lib/db";
import { serveAd, makeViewerKey } from "@/lib/adEngine";
import { clientIp, hit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/**
 * GET /api/ads/serve?articleId=&locale=&category=
 * 按定向匹配一条广告并记一次曝光；无匹配返回 { ad: null }（前端降级自有推广位）。
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const articleId = (sp.get("articleId") || "").trim() || null;
  let locale = (sp.get("locale") || "").trim();
  let category = (sp.get("category") || "").trim();
  const db = getDb();
  let authorId: number | null = null;

  if (articleId) {
    const row = getArticleRow(db, articleId);
    if (row) {
      locale = locale || row.locale;
      category = category || row.category || "";
      authorId = getArticleOwner(db, articleId);
    }
  }

  // 投放接口限流：同 IP 每分钟最多 60 次，防脚本刷广告位
  const ip = clientIp(req);
  if (!hit("adserve:" + ip, 60, 60_000).ok) {
    return NextResponse.json({ ad: null });
  }

  const ua = req.headers.get("user-agent") || "";
  const ad = serveAd(db, {
    articleId,
    locale: locale || "zh",
    category: category || "",
    viewerKey: makeViewerKey(ip, ua),
    authorId,
    ip,
  });
  return NextResponse.json({ ad }, { headers: { "Cache-Control": "no-store" } });
}
