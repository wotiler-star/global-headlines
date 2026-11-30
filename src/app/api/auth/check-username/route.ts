import { NextRequest, NextResponse } from "next/server";
import { getDb, getUserByUsername } from "@/lib/db";
import { clientIp, hit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const USER_RE = /^[a-zA-Z0-9_]{3,20}$/;

// GET /api/auth/check-username?username=xxx -> { available }
export async function GET(req: NextRequest) {
  // 兼容两种调用：独立注册页用 ?u=，弹窗用 ?username=
  const u = (
    req.nextUrl.searchParams.get("u") ||
    req.nextUrl.searchParams.get("username") ||
    ""
  ).trim();
  if (!USER_RE.test(u)) return NextResponse.json({ available: false });
  // 查重接口加限流，防止被当成用户名枚举器批量扫号
  if (!hit("chkname:" + clientIp(req), 60, 15 * 60 * 1000).ok) {
    return NextResponse.json({ available: false });
  }
  const db = getDb();
  return NextResponse.json({ available: !getUserByUsername(db, u) });
}
