/**
 * 广告变现引擎 —— 自营广告平台核心
 *
 * 设计原则：
 * 1. 管理员建活动（campaign）与素材（creative），设定计费方式/单价/预算/定向；
 * 2. 投放端按 locale/category 定向匹配活跃活动，加权轮播选出素材；
 * 3. CPM 按千次曝光、CPC 按点击计费，实时扣活动预算并结算作者分成；
 * 4. 三层防刷：viewer_key 去重、单活动频次上限、预算硬顶；
 * 5. 所有金额单位 = 分（整数），避免浮点误差。
 */
import type { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

// ------------------------------- 类型 ------------------------------------
export type Campaign = {
  id: number;
  name: string;
  advertiser: string;
  status: "draft" | "active" | "paused" | "ended";
  billing: "cpm" | "cpc";
  rate: number;
  budget: number;
  spent: number;
  daily_budget: number;
  target_locales: string;
  target_categories: string;
  weight: number;
  start_at: number;
  end_at: number;
  created_at: number;
  updated_at: number;
};

export type Creative = {
  id: number;
  campaign_id: number;
  title: string;
  description: string;
  image_url: string | null;
  target_url: string;
  cta_text: string;
  status: "active" | "paused";
  created_at: number;
};

export type ServedAd = {
  creativeId: number;
  campaignId: number;
  title: string;
  description: string;
  imageUrl: string | null;
  targetUrl: string;
  ctaText: string;
  /** 本次曝光的流水 id，点击时回传用于关联 */
  deliveryId: number;
};

export const AUTHOR_SHARE = 0.6; // 作者分成比例

// ---------------------------- 活动管理 -----------------------------------
export function listCampaigns(db: DatabaseSync): (Campaign & { creativeCount: number })[] {
  const rows = db.prepare("SELECT * FROM ad_campaigns ORDER BY id DESC").all() as Campaign[];
  return rows.map((c) => ({
    ...c,
    creativeCount: (db.prepare("SELECT COUNT(*) AS n FROM ad_creatives WHERE campaign_id = ?").get(c.id) as { n: number }).n,
  }));
}

export function getCampaign(db: DatabaseSync, id: number): Campaign | undefined {
  return db.prepare("SELECT * FROM ad_campaigns WHERE id = ?").get(id) as Campaign | undefined;
}

export function createCampaign(
  db: DatabaseSync,
  f: {
    name: string;
    advertiser?: string;
    billing?: string;
    rate?: number;
    budget?: number;
    daily_budget?: number;
    target_locales?: string[];
    target_categories?: string[];
    weight?: number;
    start_at?: number;
    end_at?: number;
    status?: string;
  }
): number {
  const now = Date.now();
  const r = db
    .prepare(
      `INSERT INTO ad_campaigns
       (name, advertiser, status, billing, rate, budget, spent, daily_budget,
        target_locales, target_categories, weight, start_at, end_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      f.name,
      f.advertiser || "",
      f.status || "draft",
      f.billing === "cpc" ? "cpc" : "cpm",
      Math.max(1, Math.floor(f.rate ?? 1000)),
      Math.max(0, Math.floor(f.budget ?? 0)),
      Math.max(0, Math.floor(f.daily_budget ?? 0)),
      JSON.stringify(f.target_locales || []),
      JSON.stringify(f.target_categories || []),
      Math.max(1, Math.floor(f.weight ?? 1)),
      Math.max(0, Math.floor(f.start_at ?? 0)),
      Math.max(0, Math.floor(f.end_at ?? 0)),
      now,
      now
    );
  return Number(r.lastInsertRowid);
}

export function updateCampaign(
  db: DatabaseSync,
  id: number,
  f: Partial<{
    name: string;
    advertiser: string;
    status: string;
    billing: string;
    rate: number;
    budget: number;
    daily_budget: number;
    target_locales: string[];
    target_categories: string[];
    weight: number;
    start_at: number;
    end_at: number;
  }>
): boolean {
  const cur = getCampaign(db, id);
  if (!cur) return false;
  const sets: string[] = [];
  const vals: (string | number)[] = [];
  const put = (k: string, v: string | number) => { sets.push(`${k} = ?`); vals.push(v); };
  if (f.name !== undefined) put("name", f.name);
  if (f.advertiser !== undefined) put("advertiser", f.advertiser);
  if (f.status !== undefined && ["draft", "active", "paused", "ended"].includes(f.status)) put("status", f.status);
  if (f.billing !== undefined && ["cpm", "cpc"].includes(f.billing)) put("billing", f.billing);
  if (f.rate !== undefined) put("rate", Math.max(1, Math.floor(f.rate)));
  if (f.budget !== undefined) put("budget", Math.max(0, Math.floor(f.budget)));
  if (f.daily_budget !== undefined) put("daily_budget", Math.max(0, Math.floor(f.daily_budget)));
  if (f.target_locales !== undefined) put("target_locales", JSON.stringify(f.target_locales));
  if (f.target_categories !== undefined) put("target_categories", JSON.stringify(f.target_categories));
  if (f.weight !== undefined) put("weight", Math.max(1, Math.floor(f.weight)));
  if (f.start_at !== undefined) put("start_at", Math.max(0, Math.floor(f.start_at)));
  if (f.end_at !== undefined) put("end_at", Math.max(0, Math.floor(f.end_at)));
  if (!sets.length) return true;
  put("updated_at", Date.now());
  vals.push(id);
  db.prepare(`UPDATE ad_campaigns SET ${sets.join(", ")} WHERE id = ?`).run(...vals);
  return true;
}

export function deleteCampaign(db: DatabaseSync, id: number): boolean {
  const r = db.prepare("DELETE FROM ad_campaigns WHERE id = ?").run(id);
  db.prepare("DELETE FROM ad_creatives WHERE campaign_id = ?").run(id);
  return Number(r.changes) > 0;
}

// ---------------------------- 素材管理 -----------------------------------
export function listCreatives(db: DatabaseSync, campaignId: number): Creative[] {
  return db.prepare("SELECT * FROM ad_creatives WHERE campaign_id = ? ORDER BY id DESC").all(campaignId) as Creative[];
}

export function createCreative(
  db: DatabaseSync,
  f: { campaign_id: number; title: string; description?: string; image_url?: string; target_url: string; cta_text?: string }
): number {
  if (!getCampaign(db, f.campaign_id)) throw new Error("campaign not found");
  const r = db
    .prepare(
      `INSERT INTO ad_creatives (campaign_id, title, description, image_url, target_url, cta_text, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`
    )
    .run(f.campaign_id, f.title, f.description || "", f.image_url || null, f.target_url, f.cta_text || "了解更多", Date.now());
  return Number(r.lastInsertRowid);
}

export function deleteCreative(db: DatabaseSync, id: number): boolean {
  const r = db.prepare("DELETE FROM ad_creatives WHERE id = ?").run(id);
  return Number(r.changes) > 0;
}

// ---------------------------- 投放匹配 -----------------------------------
function todayStart(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function parseList(s: string): string[] {
  try { const v = JSON.parse(s); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}

/** 活动是否可投：状态/时段/总预算/日预算 */
function campaignEligible(db: DatabaseSync, c: Campaign, now: number): boolean {
  if (c.status !== "active") return false;
  if (c.start_at && now < c.start_at) return false;
  if (c.end_at && now > c.end_at) return false;
  if (c.budget > 0 && c.spent >= c.budget) return false;
  if (c.daily_budget > 0) {
    const daySpent = (db.prepare(
      "SELECT COALESCE(SUM(cost), 0) AS s FROM ad_deliveries WHERE campaign_id = ? AND created_at >= ?"
    ).get(c.id, todayStart()) as { s: number }).s;
    if (daySpent >= c.daily_budget) return false;
  }
  return true;
}

/** 定向匹配：locale/category 为空数组表示不限 */
function targeted(c: Campaign, locale: string, category: string): boolean {
  const ls = parseList(c.target_locales);
  const cs = parseList(c.target_categories);
  if (ls.length && !ls.includes(locale)) return false;
  if (cs.length && !cs.includes(category)) return false;
  return true;
}

/** viewer_key：IP + UA + 当天，哈希后只留短串，不存原文 */
export function makeViewerKey(ip: string, ua: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${ip}|${ua}|${day}`).digest("hex").slice(0, 24);
}

const IMPRESSION_WINDOW = 60 * 1000; // 同一 viewer 对同一活动 60s 内只计一次曝光

/**
 * 选活动 + 素材并记录一次曝光，返回可渲染的广告。
 * 无匹配活动返回 null（投放端可降级为自有推广位）。
 */
export function serveAd(
  db: DatabaseSync,
  ctx: { articleId: string | null; locale: string; category: string; viewerKey: string; authorId: number | null; ip: string }
): ServedAd | null {
  const now = Date.now();
  const all = db.prepare("SELECT * FROM ad_campaigns WHERE status = 'active'").all() as Campaign[];
  // 加权轮播：按 weight 展开权重池
  const pool: Campaign[] = [];
  for (const c of all) {
    if (!campaignEligible(db, c, now) || !targeted(c, ctx.locale, ctx.category)) continue;
    // 频次控制：同一 viewer 对同一活动 60s 内不再重复曝光
    const recent = db.prepare(
      "SELECT 1 FROM ad_deliveries WHERE campaign_id = ? AND viewer_key = ? AND kind = 'impression' AND created_at >= ? LIMIT 1"
    ).get(c.id, ctx.viewerKey, now - IMPRESSION_WINDOW);
    if (recent) continue;
    for (let i = 0; i < Math.min(c.weight, 20); i++) pool.push(c);
  }
  if (!pool.length) return null;
  const campaign = pool[Math.floor(Math.random() * pool.length)];
  const creatives = db.prepare("SELECT * FROM ad_creatives WHERE campaign_id = ? AND status = 'active'").all(campaign.id) as Creative[];
  if (!creatives.length) return null;
  const creative = creatives[Math.floor(Math.random() * creatives.length)];

  // CPM 每次曝光成本 = rate/1000（至少 1 分）；CPC 曝光不计费，点击才计
  const cost = campaign.billing === "cpm" ? Math.max(1, Math.round(campaign.rate / 1000)) : 0;
  const authorShare = cost > 0 && ctx.authorId ? Math.round(cost * AUTHOR_SHARE) : 0;
  const r = db
    .prepare(
      `INSERT INTO ad_deliveries (campaign_id, creative_id, article_id, author_id, viewer_key, kind, cost, author_share, created_at)
       VALUES (?, ?, ?, ?, ?, 'impression', ?, ?, ?)`
    )
    .run(campaign.id, creative.id, ctx.articleId, ctx.authorId, ctx.viewerKey, cost, authorShare, now);
  const deliveryId = Number(r.lastInsertRowid);

  // 扣活动预算 + 作者分成入账（在事务外由调用方保证，这里用单条 UPDATE 原子够用）
  if (cost > 0) {
    db.prepare("UPDATE ad_campaigns SET spent = spent + ?, updated_at = ? WHERE id = ?").run(cost, now, campaign.id);
  }
  if (authorShare > 0 && ctx.authorId) {
    db.prepare("UPDATE users SET balance = balance + ? WHERE id = ?").run(authorShare, ctx.authorId);
  }

  return {
    creativeId: creative.id,
    campaignId: campaign.id,
    title: creative.title,
    description: creative.description,
    imageUrl: creative.image_url,
    targetUrl: creative.target_url,
    ctaText: creative.cta_text,
    deliveryId,
  };
}

/**
 * 点击计费：只有 CPC 活动且关联到曝光流水才计费；同一 viewer 对同一创意 60s 内只计一次。
 * 返回本次作者分成（分），0 表示未计费。
 */
export function recordClick(
  db: DatabaseSync,
  ctx: { deliveryId: number; viewerKey: string; authorId: number | null }
): number {
  const imp = db.prepare("SELECT * FROM ad_deliveries WHERE id = ? AND kind = 'impression'").get(ctx.deliveryId) as
    | { id: number; campaign_id: number; creative_id: number; author_id: number | null; viewer_key: string }
    | undefined;
  if (!imp || imp.viewer_key !== ctx.viewerKey) return 0;
  const campaign = getCampaign(db, imp.campaign_id);
  if (!campaign || campaign.billing !== "cpc") return 0;
  const dup = db.prepare(
    "SELECT 1 FROM ad_deliveries WHERE viewer_key = ? AND creative_id = ? AND kind = 'click' AND created_at >= ? LIMIT 1"
  ).get(ctx.viewerKey, imp.creative_id, Date.now() - IMPRESSION_WINDOW);
  if (dup) return 0;
  if (campaign.budget > 0 && campaign.spent + campaign.rate > campaign.budget) return 0;

  const authorId = imp.author_id ?? ctx.authorId;
  const authorShare = authorId ? Math.round(campaign.rate * AUTHOR_SHARE) : 0;
  const now = Date.now();
  db.prepare(
    `INSERT INTO ad_deliveries (campaign_id, creative_id, article_id, author_id, viewer_key, kind, cost, author_share, created_at)
     VALUES (?, ?, NULL, ?, ?, 'click', ?, ?, ?)`
  ).run(campaign.id, imp.creative_id, authorId, ctx.viewerKey, campaign.rate, authorShare, now);
  db.prepare("UPDATE ad_campaigns SET spent = spent + ?, updated_at = ? WHERE id = ?").run(campaign.rate, now, campaign.id);
  if (authorShare > 0 && authorId) {
    db.prepare("UPDATE users SET balance = balance + ? WHERE id = ?").run(authorShare, authorId);
  }
  return authorShare;
}

// ---------------------------- 数据报表 -----------------------------------
export type AdDashboard = {
  totalImpressions: number;
  totalClicks: number;
  totalCost: number;       // 广告主总消耗（分）
  totalAuthorShare: number; // 作者总分成的（分）
  ctr: number;             // 点击率 %
  ecpm: number;            // 千次曝光收益（分）
  activeCampaigns: number;
  byDay: { day: string; impressions: number; clicks: number; cost: number }[];
  byCampaign: { id: number; name: string; billing: string; impressions: number; clicks: number; cost: number; budget: number; spent: number }[];
};

export function getAdDashboard(db: DatabaseSync, days = 14): AdDashboard {
  const totals = db.prepare(
    `SELECT
       SUM(CASE WHEN kind='impression' THEN 1 ELSE 0 END) AS imps,
       SUM(CASE WHEN kind='click' THEN 1 ELSE 0 END) AS clicks,
       COALESCE(SUM(cost), 0) AS cost,
       COALESCE(SUM(author_share), 0) AS share
     FROM ad_deliveries`
  ).get() as { imps: number | null; clicks: number | null; cost: number; share: number };
  const imps = totals.imps || 0;
  const clicks = totals.clicks || 0;
  const since = Date.now() - days * 86400000;
  const byDay = db.prepare(
    `SELECT strftime('%Y-%m-%d', created_at/1000, 'unixepoch') AS day,
       SUM(CASE WHEN kind='impression' THEN 1 ELSE 0 END) AS impressions,
       SUM(CASE WHEN kind='click' THEN 1 ELSE 0 END) AS clicks,
       COALESCE(SUM(cost), 0) AS cost
     FROM ad_deliveries WHERE created_at >= ? GROUP BY day ORDER BY day`
  ).all(since) as AdDashboard["byDay"];
  const byCampaign = db.prepare(
    `SELECT c.id, c.name, c.billing, c.budget, c.spent,
       SUM(CASE WHEN d.kind='impression' THEN 1 ELSE 0 END) AS impressions,
       SUM(CASE WHEN d.kind='click' THEN 1 ELSE 0 END) AS clicks,
       COALESCE(SUM(d.cost), 0) AS cost
     FROM ad_campaigns c LEFT JOIN ad_deliveries d ON d.campaign_id = c.id
     GROUP BY c.id ORDER BY c.id DESC`
  ).all() as AdDashboard["byCampaign"];
  const activeCampaigns = (db.prepare("SELECT COUNT(*) AS n FROM ad_campaigns WHERE status='active'").get() as { n: number }).n;
  return {
    totalImpressions: imps,
    totalClicks: clicks,
    totalCost: totals.cost,
    totalAuthorShare: totals.share,
    ctr: imps ? Math.round((clicks / imps) * 10000) / 100 : 0,
    ecpm: imps ? Math.round((totals.cost / imps) * 1000 * 100) / 100 : 0,
    activeCampaigns,
    byDay,
    byCampaign,
  };
}

/** 作者广告收入明细（近 N 天） */
export function getAuthorAdEarnings(db: DatabaseSync, authorId: number, limit = 50) {
  const rows = db.prepare(
    `SELECT id, kind, cost, author_share, article_id, created_at
     FROM ad_deliveries WHERE author_id = ? AND author_share > 0 ORDER BY id DESC LIMIT ?`
  ).all(authorId, limit) as { id: number; kind: string; cost: number; author_share: number; article_id: string | null; created_at: number }[];
  const sum = db.prepare(
    "SELECT COALESCE(SUM(author_share),0) AS s, COUNT(*) AS n FROM ad_deliveries WHERE author_id = ?"
  ).get(authorId) as { s: number; n: number };
  return { total: sum.s, count: sum.n, items: rows };
}

// ---------------------------- 提现管理 -----------------------------------
export type Withdrawal = {
  id: number;
  user_id: number;
  amount: number;
  status: "pending" | "approved" | "rejected";
  requested_at: number;
  handled_at: number | null;
  handled_by: number | null;
  note: string;
};

/** 申请提现：从可用余额转入冻结余额，生成待审单 */
export function requestWithdrawal(db: DatabaseSync, userId: number, amount: number, note = ""): number | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const row = db.prepare("SELECT balance FROM users WHERE id = ?").get(userId) as { balance: number } | undefined;
  if (!row || row.balance < amount) return null;
  const now = Date.now();
  const r = db.prepare(
    "INSERT INTO ad_withdrawals (user_id, amount, status, requested_at, note) VALUES (?, ?, 'pending', ?, ?)"
  ).run(userId, Math.floor(amount), now, note);
  db.prepare("UPDATE users SET balance = balance - ?, frozen_balance = frozen_balance + ? WHERE id = ?").run(amount, amount, userId);
  return Number(r.lastInsertRowid);
}

export function listWithdrawals(db: DatabaseSync, status?: string): (Withdrawal & { username: string })[] {
  const sql = status
    ? "SELECT w.*, u.username FROM ad_withdrawals w JOIN users u ON u.id = w.user_id WHERE w.status = ? ORDER BY w.id DESC"
    : "SELECT w.*, u.username FROM ad_withdrawals w JOIN users u ON u.id = w.user_id ORDER BY w.id DESC";
  return (status ? db.prepare(sql).all(status) : db.prepare(sql).all()) as (Withdrawal & { username: string })[];
}

/** 审核：通过=冻结扣减（已付款）；驳回=冻结退回可用余额 */
export function handleWithdrawal(db: DatabaseSync, id: number, approve: boolean, adminId: number, note = ""): boolean {
  const w = db.prepare("SELECT * FROM ad_withdrawals WHERE id = ? AND status = 'pending'").get(id) as Withdrawal | undefined;
  if (!w) return false;
  if (approve) {
    db.prepare("UPDATE users SET frozen_balance = frozen_balance - ? WHERE id = ?").run(w.amount, w.user_id);
  } else {
    db.prepare("UPDATE users SET frozen_balance = frozen_balance - ?, balance = balance + ? WHERE id = ?").run(w.amount, w.amount, w.user_id);
  }
  db.prepare("UPDATE ad_withdrawals SET status = ?, handled_at = ?, handled_by = ?, note = ? WHERE id = ?").run(
    approve ? "approved" : "rejected", Date.now(), adminId, note, id
  );
  return true;
}
