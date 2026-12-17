import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { COMMENT_STATUSES, comments } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";

const patchCommentSchema = z.object({
  status: z.enum(COMMENT_STATUSES),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "comments.moderate");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();
  const [existing] = await db.select().from(comments).where(eq(comments.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = patchCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  await db
    .update(comments)
    .set({ status: parsed.data.status })
    .where(eq(comments.id, id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "comment.moderate",
    entityType: "comment",
    entityId: id,
    summary: `Marked comment by ${existing.authorName} as ${parsed.data.status}`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true, status: parsed.data.status });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "comments.moderate");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();
  const [existing] = await db.select().from(comments).where(eq(comments.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  }

  await db.delete(comments).where(eq(comments.id, id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "comment.delete",
    entityType: "comment",
    entityId: id,
    summary: `Deleted comment by ${existing.authorName}`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true });
}
