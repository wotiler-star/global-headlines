import { NextRequest, NextResponse } from "next/server";
import { getDb, recordAdEvent, getArticleOwner, createMessage } from "@/lib/db";
import { makeViewerKey, recordClick } from "@/lib/adEngine";
import { clientIp, hit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

// 兼容旧版固定单价（serve 未接入时的兜底），新的 CPM/CPC 由 /api/ads/serve + click 完成
const LEGACY_REVENUE: Record<string, number> = { impression: 1, click: 5 };
const LEGACY_SHARE = 0.6;

/**
 * POST /api/ads/event
 *  - { kind:'click', deliveryId, articleId? } → 新引擎 CPC 计费（推荐）
 *  - { kind:'impression'|'click', articleId? } → 旧版兜底计费（无 deliveryId 时）
 */
export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体格式错误" }, { status: 400 });
  }
  const kind = String(body?.kind ?? "");
  const articleId = body?.articleId ? String(body.articleId).trim() : null;
  const deliveryId = Number(body?.deliveryId ?? 0);
  if (kind !== "impression" && kind !== "click") {
    return NextResponse.json({ error: "kind 不合法" }, { status: 400 });
  }

  const ip = clientIp(req);
  const ua = req.headers.get("user-agent") || "";
  const viewerKey = makeViewerKey(ip, ua);

  // 点击上报限流：同 IP 1 分钟最多 30 次
  if (!hit("adclick:" + ip, 30, 60_000).ok) {
    return NextResponse.json({ ok: false, throttled: true });
  }

  // 新引擎：CPC 点击计费
  if (kind === "click" && deliveryId > 0) {
    const db = getDb();
    const share = recordClick(db, { deliveryId, viewerKey, authorId: null });
    return NextResponse.json({ ok: true, credited: share });
  }

  // 旧版兜底（keep backward compatibility）
  const db = getDb();
  const owner = articleId ? getArticleOwner(db, articleId) : null;
  const gross = LEGACY_REVENUE[kind];
  const share = owner ? Math.round(gross * LEGACY_SHARE) : 0;
  recordAdEvent(db, owner, articleId, kind, share);
  if (owner && share > 0) {
    const r = db.prepare("SELECT balance FROM users WHERE id = ?").get(owner) as { balance: number } | undefined;
    const balance = (r?.balance ?? 0) + share;
    db.prepare("UPDATE users SET balance = ? WHERE id = ?").run(balance, owner);
    if (kind === "click") {
      createMessage(db, owner, "广告分成入账", `你的稿件获得一次广告点击，分成 +${share} 分，当前余额 ${balance} 分。`, "reward");
    }
  }
  return NextResponse.json({ ok: true, credited: share });
}
