import { cookies, headers } from "next/headers";
import {
  getDb,
  createSession,
  getUserBySession,
  deleteSession,
  deleteSessionsForUser,
  purgeExpiredSessions,
} from "./db";

export const SESSION_COOKIE = "gh_session";
export const SESSION_TTL = 30 * 24 * 3600 * 1000;
/** 勾选「记住我」时的长效会话 */
export const SESSION_TTL_REMEMBER = 180 * 24 * 3600 * 1000;

// 过期会话清理节流：进程内最多每 10 分钟扫一次，避免每次请求都写库
let lastPurge = 0;
const PURGE_INTERVAL = 10 * 60 * 1000;
function maybePurge(db: ReturnType<typeof getDb>) {
  const now = Date.now();
  if (now - lastPurge < PURGE_INTERVAL) return;
  lastPurge = now;
  try {
    purgeExpiredSessions(db);
  } catch {
    /* 清理失败不影响鉴权主流程 */
  }
}

export type SessionUser = {
  id: number;
  username: string;
  email: string | null;
  role: string;
  banned: number;
  created_at: number;
};

// 读取当前登录用户（基于 httpOnly 会话 cookie）。无登录返回 null。
export async function getCurrentUser(): Promise<SessionUser | null> {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = getDb();
  maybePurge(db);
  const u = getUserBySession(db, token);
  if (!u) {
    // 会话过期或用户被封禁：返回未登录。cookie 的清除由 Route Handler / Server Action
    // 负责——Server Component 中调用 cookies().delete() 会抛「只读」错误。
    return null;
  }
  return { id: u.id, username: u.username, email: u.email, role: u.role, banned: u.banned, created_at: u.created_at };
}

// 要求管理员权限；否则抛出 Response（由路由捕获返回 403）
export async function requireAdmin(): Promise<SessionUser> {
  const u = await getCurrentUser();
  if (!u) throw new Response("Unauthorized", { status: 401 });
  if (u.role !== "admin" || u.banned === 1) throw new Response("Forbidden", { status: 403 });
  return u;
}

// 建立会话并写入 cookie（注册/登录成功后调用）
export async function startSession(userId: number, ttlMs: number = SESSION_TTL): Promise<string> {
  const db = getDb();
  // 每次登录只保留最新一个会话：杜绝旧设备/泄露 cookie 长期有效
  deleteSessionsForUser(db, userId);
  const token = createSession(db, userId, ttlMs);
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(Date.now(), userId);
  // 仅当真实传输为 HTTPS 时才置 Secure，否则本地/HTTP 部署下浏览器会丢弃 cookie
  const h = await headers();
  const isHttps = h.get("x-forwarded-proto") === "https";
  const c = await cookies();
  c.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(ttlMs / 1000),
    secure: isHttps,
  });
  return token;
}

// 注销：删除服务端会话记录 + 清除 cookie
export async function endSession() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = getDb();
    deleteSession(db, token);
  }
  c.delete(SESSION_COOKIE);
}

/** 吊销指定用户全部会话（改密成功后调用；当前会话也随之失效，需重新登录） */
export async function revokeUserSessions(userId: number) {
  const db = getDb();
  deleteSessionsForUser(db, userId);
  (await cookies()).delete(SESSION_COOKIE);
}
