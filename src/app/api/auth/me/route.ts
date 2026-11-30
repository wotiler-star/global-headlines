import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    // Route Handler 允许写 cookie：顺手清掉已失效会话的残留 cookie
    const c = await cookies();
    if (c.has(SESSION_COOKIE)) c.delete(SESSION_COOKIE);
    return NextResponse.json({ user: null });
  }
  const db = getDb();
  const row = db.prepare("SELECT avatar FROM users WHERE id = ?").get(user.id) as
    | { avatar: string | null }
    | undefined;
  return NextResponse.json({ user: { ...user, avatar: row?.avatar ?? null } });
}
