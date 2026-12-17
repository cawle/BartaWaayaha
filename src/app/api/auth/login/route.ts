import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { admins } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { verifyPassword } from "@/lib/auth/crypto";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  createAdminSession,
  ensureInitialAdminFromEnv,
  getClientIp,
  isAuthorizedAdminEmail,
  logAdminActivity,
  recordFailedLoginAttempt,
  setSessionCookie,
  verifySameOriginRequest,
} from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, "Password is required").max(128),
});

export async function POST(request: Request) {
  const sameOrigin = await verifySameOriginRequest(request);
  if (!sameOrigin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email or password" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const ip = await getClientIp();
  const ipRateKey = `ip:${ip}`;
  const emailRateKey = `email:${email}`;

  const [ipLimit, emailLimit] = await Promise.all([
    checkLoginRateLimit(ipRateKey),
    checkLoginRateLimit(emailRateKey),
  ]);

  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds);
    return NextResponse.json(
      { error: `Too many login attempts. Please try again in ${retryAfter} seconds.` },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      }
    );
  }

  // Strictly reject any email other than the single authorized administrator email
  if (!(await isAuthorizedAdminEmail(email))) {
    await Promise.all([
      recordFailedLoginAttempt(ipRateKey),
      recordFailedLoginAttempt(emailRateKey),
    ]);
    await logAdminActivity({
      adminId: null,
      action: "admin.login.rejected",
      entityType: "session",
      summary: `Rejected unauthorized login attempt for ${email}`,
      ipAddress: ip,
    });
    return NextResponse.json(
      { error: "Access denied. This account is not authorized." },
      { status: 401 }
    );
  }

  try {
    await ensureInitialAdminFromEnv();

    const db = await getDb();
    const rows = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
    const admin = rows[0];

    if (!admin) {
      await Promise.all([
        recordFailedLoginAttempt(ipRateKey),
        recordFailedLoginAttempt(emailRateKey),
      ]);
      return NextResponse.json({ error: "Administrator account is not provisioned." }, { status: 401 });
    }

    if (!admin.isActive) {
      return NextResponse.json(
        { error: "This administrator account has been deactivated." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, admin.passwordHash);
    if (!valid) {
      await Promise.all([
        recordFailedLoginAttempt(ipRateKey),
        recordFailedLoginAttempt(emailRateKey),
      ]);
      await db
        .update(admins)
        .set({ failedLoginAttempts: admin.failedLoginAttempts + 1 })
        .where(eq(admins.id, admin.id));

      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await Promise.all([clearLoginRateLimit(ipRateKey), clearLoginRateLimit(emailRateKey)]);

    const token = await createAdminSession(admin.id, request);
    await setSessionCookie(token);

    await logAdminActivity({
      adminId: admin.id,
      action: "admin.login",
      entityType: "session",
      summary: `Administrator ${admin.email} signed in`,
      ipAddress: ip,
    });

    return NextResponse.json({
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Authentication failed" },
      { status: 500 }
    );
  }
}
