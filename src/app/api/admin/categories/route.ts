import { NextResponse } from "next/server";
import { asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { categories, media, posts } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";
import { slugifyText } from "@/lib/tiptap";

const categoryPayloadSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(120),
  slug: z.string().trim().max(150).optional(),
  description: z.string().max(500).default(""),
  imageMediaId: z.string().uuid().nullable().optional(),
  color: z.string().max(30).nullable().optional(),
  sortOrder: z.number().int().default(0),
});

async function ensureUniqueCategorySlug(desired: string, excludeId?: string): Promise<string> {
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

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "categories.manage");
  if (!guard.ok) return guard.response;

  const db = await getDb();
  const [cats, postCounts] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        color: categories.color,
        sortOrder: categories.sortOrder,
        imageMediaId: categories.imageMediaId,
        imageUrl: media.url,
        createdAt: categories.createdAt,
      })
      .from(categories)
      .leftJoin(media, eq(categories.imageMediaId, media.id))
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({ categoryId: posts.primaryCategoryId, value: count() })
      .from(posts)
      .groupBy(posts.primaryCategoryId),
  ]);

  const countMap = new Map(postCounts.map((c) => [c.categoryId, c.value]));

  return NextResponse.json({
    categories: cats.map((c) => ({
      ...c,
      articleCount: countMap.get(c.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi(request, "categories.manage");
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = categoryPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const categoryId = crypto.randomUUID();
  const slug = await ensureUniqueCategorySlug(parsed.data.slug || parsed.data.name);

  await db.insert(categories).values({
    id: categoryId,
    name: parsed.data.name,
    slug,
    description: parsed.data.description,
    imageMediaId: parsed.data.imageMediaId ?? null,
    color: parsed.data.color ?? null,
    sortOrder: parsed.data.sortOrder,
  });

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "category.create",
    entityType: "category",
    entityId: categoryId,
    summary: `Created category "${parsed.data.name}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ id: categoryId, slug }, { status: 201 });
}
