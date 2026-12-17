import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { and, count, eq, gt, isNull } from "drizzle-orm";
import { activityLogs, admins, loginRateLimits, sessions, type AdminRole } from "@/db/schema";
import { getDb, getEnvSecret } from "@/lib/cloudflare";
import { generateSessionToken, hashPassword, hashSessionToken } from "@/lib/auth/crypto";
import { hasPermission, type Permission } from "@/lib/auth/rbac";

export const SESSION_COOKIE_NAME = "bw_admin_session";
export const AUTHORIZED_ADMIN_EMAIL = "abdicaziizkhalid@gmail.com";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 15; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 8;

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  bio: string | null;
  avatarMediaId: string | null;
  sessionId: string;
}

export async function getAuthorizedAdminEmail(): Promise<string> {
  const configured = await getEnvSecret("ADMIN_EMAIL");
  return (configured || AUTHORIZED_ADMIN_EMAIL).toLowerCase();
}

export async function isAuthorizedAdminEmail(email: string): Promise<boolean> {
  const authorized = await getAuthorizedAdminEmail();
  return email.trim().toLowerCase() === authorized;
}

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const cfIp = hdrs.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "127.0.0.1";
}

export async function verifySameOriginRequest(request: Request): Promise<boolean> {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin) {
    const fetchSite = request.headers.get("sec-fetch-site");
    return fetchSite !== "cross-site";
  }

  try {
    const originHost = new URL(origin).host;
    return Boolean(host && originHost === host);
  } catch {
    return false;
  }
}

export async function hasAnyAdminAccount(): Promise<boolean> {
  try {
    const db = await getDb();
    const [row] = await db.select({ total: count() }).from(admins);
    return (row?.total ?? 0) > 0;
  } catch {
    return false;
  }
}

/**
 * Provision the single authorized administrator account in D1 from environment secrets
 * (ADMIN_PASSWORD_HASH or ADMIN_PASSWORD) if it does not yet exist.
 */
export async function ensureInitialAdminFromEnv(): Promise<void> {
  const db = await getDb();
  const authorizedEmail = await getAuthorizedAdminEmail();

  const [existing] = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.email, authorizedEmail))
    .limit(1);

  if (existing) {
    return;
  }

  const envHash = await getEnvSecret("ADMIN_PASSWORD_HASH");
  const envPlain = await getEnvSecret("ADMIN_PASSWORD");

  let passwordHash: string | null = null;
  if (envHash && envHash.startsWith("$argon2id$")) {
    passwordHash = envHash;
  } else if (envPlain && envPlain.length > 0) {
    passwordHash = await hashPassword(envPlain);
  }

  if (!passwordHash) {
    return;
  }

  await db.insert(admins).values({
    id: crypto.randomUUID(),
    email: authorizedEmail,
    name: "Abdicaziiz Khalid",
    passwordHash,
    role: "super_admin",
    isActive: true,
  });
}

async function computeSessionTokenHash(rawToken: string): Promise<string> {
  const secret = await getEnvSecret("SESSION_SECRET");
  return hashSessionToken(rawToken, secret);
}

export async function createAdminSession(adminId: string, request?: Request): Promise<string> {
  const db = await getDb();
  const rawToken = generateSessionToken();
  const tokenHash = await computeSessionTokenHash(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  const ipAddress = request
    ? request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      null
    : await getClientIp();
  const userAgent = request ? request.headers.get("user-agent") : null;

  await db.insert(sessions).values({
    adminId,
    tokenHash,
    ipAddress,
    userAgent: userAgent?.slice(0, 500) ?? null,
    expiresAt,
  });

  await db
    .update(admins)
    .set({ lastLoginAt: now, failedLoginAttempts: 0, lockedUntil: null })
    .where(eq(admins.id, adminId));

  return rawToken;
}

export async function setSessionCookie(rawToken: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentAdmin(): Promise<AuthenticatedAdmin | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = await computeSessionTokenHash(rawToken);
    const db = await getDb();
    const now = new Date();

    const rows = await db
      .select({
        id: admins.id,
        email: admins.email,
        name: admins.name,
        role: admins.role,
        bio: admins.bio,
        avatarMediaId: admins.avatarMediaId,
        isActive: admins.isActive,
        sessionId: sessions.id,
      })
      .from(sessions)
      .innerJoin(admins, eq(sessions.adminId, admins.id))
      .where(
        and(
          eq(sessions.tokenHash, tokenHash),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, now)
        )
      )
      .limit(1);

    const row = rows[0];
    if (!row || !row.isActive) {
      return null;
    }

    if (!(await isAuthorizedAdminEmail(row.email))) {
      return null;
    }

    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      bio: row.bio,
      avatarMediaId: row.avatarMediaId,
      sessionId: row.sessionId,
    };
  } catch {
    return null;
  }
}

export async function revokeCurrentSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return;

    const tokenHash = await computeSessionTokenHash(rawToken);
    const db = await getDb();
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.tokenHash, tokenHash));
  } catch {
    // Ignore revoke errors on cleanup
  }
}

/**
 * Server Component guard for all protected /admin dashboard routes.
 */
export async function requireAdmin(permission: Permission = "dashboard.view"): Promise<AuthenticatedAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (!hasPermission(admin.role, permission)) {
    redirect("/admin?forbidden=1");
  }
  return admin;
}

export type AdminApiGuardResult =
  | { ok: true; admin: AuthenticatedAdmin }
  | { ok: false; response: NextResponse };

/**
 * Independent server-side API route guard verifying CSRF same-origin, session, and RBAC permission.
 */
export async function requireAdminApi(
  request: Request,
  permission: Permission = "dashboard.view"
): Promise<AdminApiGuardResult> {
  const sameOrigin = await verifySameOriginRequest(request);
  if (!sameOrigin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid request origin" }, { status: 403 }),
    };
  }

  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (!hasPermission(admin.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient permissions for this action" },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin };
}

export async function checkLoginRateLimit(
  rateKey: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const db = await getDb();
  const now = new Date();
  const rows = await db
    .select()
    .from(loginRateLimits)
    .where(eq(loginRateLimits.rateKey, rateKey))
    .limit(1);

  const entry = rows[0];
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.lockedUntil && entry.lockedUntil.getTime() > now.getTime()) {
    const retryAfterSeconds = Math.ceil((entry.lockedUntil.getTime() - now.getTime()) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  if (now.getTime() - entry.windowStartedAt.getTime() > RATE_LIMIT_WINDOW_MS) {
    await db
      .update(loginRateLimits)
      .set({ attempts: 0, windowStartedAt: now, lockedUntil: null })
      .where(eq(loginRateLimits.id, entry.id));
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordFailedLoginAttempt(rateKey: string): Promise<void> {
  const db = await getDb();
  const now = new Date();
  const rows = await db
    .select()
    .from(loginRateLimits)
    .where(eq(loginRateLimits.rateKey, rateKey))
    .limit(1);

  const entry = rows[0];
  if (!entry) {
    await db.insert(loginRateLimits).values({
      rateKey,
      attempts: 1,
      windowStartedAt: now,
      lockedUntil: null,
    });
    return;
  }

  const windowExpired = now.getTime() - entry.windowStartedAt.getTime() > RATE_LIMIT_WINDOW_MS;
  const nextAttempts = windowExpired ? 1 : entry.attempts + 1;
  const nextWindowStart = windowExpired ? now : entry.windowStartedAt;
  const lockedUntil =
    nextAttempts >= RATE_LIMIT_MAX_ATTEMPTS
      ? new Date(now.getTime() + RATE_LIMIT_WINDOW_MS)
      : null;

  await db
    .update(loginRateLimits)
    .set({
      attempts: nextAttempts,
      windowStartedAt: nextWindowStart,
      lockedUntil,
    })
    .where(eq(loginRateLimits.id, entry.id));
}

export async function clearLoginRateLimit(rateKey: string): Promise<void> {
  const db = await getDb();
  await db.delete(loginRateLimits).where(eq(loginRateLimits.rateKey, rateKey));
}

export async function logAdminActivity(params: {
  adminId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    const db = await getDb();
    await db.insert(activityLogs).values({
      adminId: params.adminId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      summary: params.summary,
      metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
      ipAddress: params.ipAddress ?? null,
    });
  } catch {
    // Audit logging should not crash primary mutations
  }
}
