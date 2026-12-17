import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { media } from "@/db/schema";
import { getDb, getMediaBucket } from "@/lib/cloudflare";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";

const updateSchema = z.object({
  altText: z.string().max(300).optional(),
  caption: z.string().max(500).optional(),
  folder: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i)
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "media.edit");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();
  const [existing] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(media)
    .set({
      altText: parsed.data.altText ?? existing.altText,
      caption: parsed.data.caption ?? existing.caption,
      folder: parsed.data.folder ? parsed.data.folder.toLowerCase() : existing.folder,
    })
    .where(eq(media.id, id))
    .returning();

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "media.update",
    entityType: "media",
    entityId: id,
    summary: `Updated media metadata for ${existing.originalFilename}`,
    ipAddress: ip,
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "media.delete");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();
  const [existing] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  }

  try {
    const bucket = await getMediaBucket();
    await bucket.delete(existing.objectKey);
  } catch {
    // Proceed with DB cleanup if R2 key was already absent
  }

  await db.delete(media).where(eq(media.id, id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "media.delete",
    entityType: "media",
    entityId: id,
    summary: `Deleted media asset ${existing.originalFilename}`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true });
}
