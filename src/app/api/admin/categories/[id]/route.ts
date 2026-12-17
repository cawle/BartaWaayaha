import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { categories } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";
import { slugifyText } from "@/lib/tiptap";

const patchCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(120).optional(),
  slug: z.string().trim().max(150).optional(),
  description: z.string().max(500).optional(),
  imageMediaId: z.string().uuid().nullable().optional(),
  color: z.string().max(30).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

async function ensureUniqueCategorySlug(desired: string, excludeId: string): Promise<string> {
  const db = await getDb();
  const base = slugifyText(desired);
  let candidate = base;
  let counter = 1;

  while (counter < 50) {
    const [existing] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, candidate))
      .limit(1);

    if (!existing || existing.id === excludeId) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }

  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "categories.manage");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = patchCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const nextName = parsed.data.name ?? existing.name;
  const nextSlug =
    parsed.data.slug !== undefined || parsed.data.name !== undefined
      ? await ensureUniqueCategorySlug(parsed.data.slug || nextName, id)
      : existing.slug;

  await db
    .update(categories)
    .set({
      name: nextName,
      slug: nextSlug,
      description: parsed.data.description ?? existing.description,
      imageMediaId:
        parsed.data.imageMediaId !== undefined ? parsed.data.imageMediaId : existing.imageMediaId,
      color: parsed.data.color !== undefined ? parsed.data.color : existing.color,
      sortOrder: parsed.data.sortOrder ?? existing.sortOrder,
    })
    .where(eq(categories.id, id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "category.update",
    entityType: "category",
    entityId: id,
    summary: `Updated category "${nextName}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true, slug: nextSlug });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "categories.manage");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  await db.delete(categories).where(eq(categories.id, id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "category.delete",
    entityType: "category",
    entityId: id,
    summary: `Deleted category "${existing.name}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true });
}
