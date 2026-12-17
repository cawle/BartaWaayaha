import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { admins } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";
import { getSiteSettings, saveSiteSettings } from "@/lib/settings";

const updateSiteSchema = z.object({
  kind: z.literal("site"),
  siteName: z.string().trim().min(1, "Site name is required").max(80),
  siteTagline: z.string().trim().min(1, "Site tagline is required").max(280),
  contactEmail: z.string().trim().email("Valid contact email is required").max(160),
  footerNote: z.string().trim().max(200).default(""),
  moderateComments: z.boolean(),
});

const updateAccountSchema = z.object({
  kind: z.literal("account"),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  bio: z.string().max(600).default(""),
});

const updatePasswordSchema = z.object({
  kind: z.literal("password"),
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(12, "New password must be at least 12 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[a-z]/, "Password must include a lowercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});

const patchSchema = z.discriminatedUnion("kind", [
  updateSiteSchema,
  updateAccountSchema,
  updatePasswordSchema,
]);

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "settings.manage");
  if (!guard.ok) return guard.response;

  const site = await getSiteSettings();
  return NextResponse.json({
    site,
    account: {
      id: guard.admin.id,
      name: guard.admin.name,
      email: guard.admin.email,
      bio: guard.admin.bio ?? "",
    },
  });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi(request, "settings.manage");
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const ip = await getClientIp();
  const payload = parsed.data;

  if (payload.kind === "site") {
    const saved = await saveSiteSettings(
      {
        siteName: payload.siteName,
        siteTagline: payload.siteTagline,
        contactEmail: payload.contactEmail,
        footerNote: payload.footerNote,
        moderateComments: payload.moderateComments,
      },
      guard.admin.id
    );

    await logAdminActivity({
      adminId: guard.admin.id,
      action: "settings.site.update",
      entityType: "site_settings",
      entityId: "general",
      summary: "Updated website settings",
      ipAddress: ip,
    });

    return NextResponse.json({ ok: true, site: saved });
  }

  if (payload.kind === "account") {
    await db
      .update(admins)
      .set({
        name: payload.name,
        bio: payload.bio.trim() || null,
      })
      .where(eq(admins.id, guard.admin.id));

    await logAdminActivity({
      adminId: guard.admin.id,
      action: "settings.account.update",
      entityType: "admin",
      entityId: guard.admin.id,
      summary: "Updated administrator profile",
      ipAddress: ip,
    });

    return NextResponse.json({ ok: true });
  }

  // Password change
  const [adminRow] = await db
    .select({ id: admins.id, passwordHash: admins.passwordHash })
    .from(admins)
    .where(eq(admins.id, guard.admin.id))
    .limit(1);

  if (!adminRow) {
    return NextResponse.json({ error: "Administrator not found" }, { status: 404 });
  }

  const valid = await verifyPassword(payload.currentPassword, adminRow.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
  }

  const nextHash = await hashPassword(payload.newPassword);
  await db
    .update(admins)
    .set({ passwordHash: nextHash })
    .where(eq(admins.id, guard.admin.id));

  await logAdminActivity({
    adminId: guard.admin.id,
    action: "settings.password.update",
    entityType: "admin",
    entityId: guard.admin.id,
    summary: "Changed administrator password",
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true });
}
