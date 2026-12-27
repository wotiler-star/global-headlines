import { NextRequest, NextResponse } from "next/server";
import { getDb, createMessage } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import {
  listCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  listCreatives,
  createCreative,
  deleteCreative,
  getAdDashboard,
  listWithdrawals,
  handleWithdrawal,
} from "@/lib/adEngine";

export const dynamic = "force-dynamic";

async function guard() {
  try {
    return await requireAdmin();
  } catch (e) {
    return e instanceof Response ? e : new Response("Forbidden", { status: 403 });
  }
}

/** GET /api/admin/ads?view=dashboard|campaigns|creatives&campaignId=&withdrawals=1 */
export async function GET(req: NextRequest) {
  const g = await guard();
  if (g instanceof Response) return NextResponse.json({ error: "forbidden" }, { status: g.status });
  const db = getDb();
  const sp = req.nextUrl.searchParams;
  const view = sp.get("view") || "dashboard";
  if (view === "campaigns") return NextResponse.json({ campaigns: listCampaigns(db) });
  if (view === "creatives") {
    const cid = Number(sp.get("campaignId") || 0);
    return NextResponse.json({ creatives: cid ? listCreatives(db, cid) : [] });
  }
  if (view === "withdrawals") {
    const status = sp.get("status") || undefined;
    return NextResponse.json({ withdrawals: listWithdrawals(db, status) });
  }
  return NextResponse.json({ dashboard: getAdDashboard(db) });
}

/** POST /api/admin/ads { action: createCampaign|updateCampaign|deleteCampaign|addCreative|deleteCreative|handleWithdrawal, ... } */
export async function POST(req: NextRequest) {
  const g = await guard();
  if (g instanceof Response) return NextResponse.json({ error: "forbidden" }, { status: g.status });
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体格式错误" }, { status: 400 });
  }
  const db = getDb();
  const action = String(body?.action || "");

  if (action === "createCampaign") {
    const name = String(body?.name || "").trim();
    if (!name) return NextResponse.json({ error: "活动名称必填" }, { status: 400 });
    const id = createCampaign(db, {
      name,
      advertiser: String(body?.advertiser || ""),
      billing: String(body?.billing || "cpm"),
      rate: Number(body?.rate ?? 1000),
      budget: Number(body?.budget ?? 0),
      daily_budget: Number(body?.daily_budget ?? 0),
      target_locales: Array.isArray(body?.target_locales) ? body.target_locales : [],
      target_categories: Array.isArray(body?.target_categories) ? body.target_categories : [],
      weight: Number(body?.weight ?? 1),
      start_at: Number(body?.start_at ?? 0),
      end_at: Number(body?.end_at ?? 0),
      status: String(body?.status || "draft"),
    });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  if (action === "updateCampaign") {
    const id = Number(body?.id || 0);
    if (!getCampaign(db, id)) return NextResponse.json({ error: "活动不存在" }, { status: 404 });
    updateCampaign(db, id, {
      name: body?.name !== undefined ? String(body.name).trim() : undefined,
      advertiser: body?.advertiser !== undefined ? String(body.advertiser) : undefined,
      status: body?.status !== undefined ? String(body.status) : undefined,
      billing: body?.billing !== undefined ? String(body.billing) : undefined,
      rate: body?.rate !== undefined ? Number(body.rate) : undefined,
      budget: body?.budget !== undefined ? Number(body.budget) : undefined,
      daily_budget: body?.daily_budget !== undefined ? Number(body.daily_budget) : undefined,
      target_locales: body?.target_locales !== undefined ? (Array.isArray(body.target_locales) ? body.target_locales : []) : undefined,
      target_categories: body?.target_categories !== undefined ? (Array.isArray(body.target_categories) ? body.target_categories : []) : undefined,
      weight: body?.weight !== undefined ? Number(body.weight) : undefined,
      start_at: body?.start_at !== undefined ? Number(body.start_at) : undefined,
      end_at: body?.end_at !== undefined ? Number(body.end_at) : undefined,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "deleteCampaign") {
    const id = Number(body?.id || 0);
    return NextResponse.json({ ok: deleteCampaign(db, id) });
  }

  if (action === "addCreative") {
    const campaignId = Number(body?.campaign_id || 0);
    const title = String(body?.title || "").trim();
    const targetUrl = String(body?.target_url || "").trim();
    if (!title || !targetUrl) return NextResponse.json({ error: "标题与落地页必填" }, { status: 400 });
    if (!/^https?:\/\//i.test(targetUrl) && !targetUrl.startsWith("/")) {
      return NextResponse.json({ error: "落地页需为 http(s) 链接或站内路径" }, { status: 400 });
    }
    try {
      const id = createCreative(db, {
        campaign_id: campaignId,
        title,
        description: String(body?.description || "").slice(0, 200),
        image_url: String(body?.image_url || "") || undefined,
        target_url: targetUrl,
        cta_text: String(body?.cta_text || "了解更多").slice(0, 30),
      });
      return NextResponse.json({ ok: true, id }, { status: 201 });
    } catch (e) {
      return NextResponse.json({ error: "活动不存在" }, { status: 404 });
    }
  }

  if (action === "deleteCreative") {
    return NextResponse.json({ ok: deleteCreative(db, Number(body?.id || 0)) });
  }

  if (action === "handleWithdrawal") {
    const id = Number(body?.id || 0);
    const approve = body?.approve === true;
    const ok = handleWithdrawal(db, id, approve, g.id, String(body?.note || "").slice(0, 200));
    if (!ok) return NextResponse.json({ error: "提现单不存在或已处理" }, { status: 404 });
    const w = listWithdrawals(db).find((x) => x.id === id);
    if (w) {
      createMessage(
        db,
        w.user_id,
        approve ? "提现已通过" : "提现已驳回",
        approve
          ? `你申请的 ${w.amount} 分提现已审核通过，平台将尽快打款。`
          : `你申请的 ${w.amount} 分提现被驳回，金额已退回可用余额。${body?.note ? "原因：" + String(body.note) : ""}`,
        "system"
      );
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "未知操作" }, { status: 400 });
}
