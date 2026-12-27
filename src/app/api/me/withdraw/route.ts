import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requestWithdrawal } from "@/lib/adEngine";

export const dynamic = "force-dynamic";

const MIN_WITHDRAW = 100; // 最低 1 元（100 分）起提
const MAX_PENDING = 5; // 最多 5 笔待审，防止重复申请

// POST /api/me/withdraw { amount? } -> 申请提现（冻结余额，待管理员审核）
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "未登录" }, { status: 401 });
  let amount: number;
  try {
    const body = await req.json().catch(() => ({}));
    amount = body?.amount !== undefined ? Math.floor(Number(body.amount)) : -1;
  } catch {
    return NextResponse.json({ error: "请求体格式错误" }, { status: 400 });
  }
  if (amount < MIN_WITHDRAW) {
    return NextResponse.json({ error: `最低提现 ${MIN_WITHDRAW} 分` }, { status: 400 });
  }
  const db = getDb();
  const pending = (db.prepare("SELECT COUNT(*) AS n FROM ad_withdrawals WHERE user_id = ? AND status = 'pending'").get(user.id) as { n: number }).n;
  if (pending >= MAX_PENDING) {
    return NextResponse.json({ error: "待审核提现申请过多，请等待处理" }, { status: 400 });
  }
  const id = requestWithdrawal(db, user.id, amount);
  if (!id) return NextResponse.json({ error: "余额不足或金额无效" }, { status: 400 });
  return NextResponse.json({ ok: true, id, amount, status: "pending" });
}
