import { NextResponse } from "next/server";
import { asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { postTags, tags } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";
import { slugifyText } from "@/lib/tiptap";

const tagSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required").max(80),
  slug: z.string().trim().max(100).optional(),
});

async function ensureUniqueTagSlug(desired: string, excludeId?: string): Promise<string> {
  const db = await getDb();
  const base = slugifyText(desired);
  let candidate = base;
  let counter = 1;

  while (counter < 50) {
    const [existing] = await db
      .select({ id: tags.id })
      .from(tags)
      .where(eq(tags.slug, candidate))
      .limit(1);

    if (!existing || existing.id === excludeId) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }

  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "tags.manage");
  if (!guard.ok) return guard.response;

  const db = await getDb();
  const [allTags, counts] = await Promise.all([
    db.select().from(tags).orderBy(asc(tags.name)),
    db.select({ tagId: postTags.tagId, value: count() }).from(postTags).groupBy(postTags.tagId),
  ]);

  const countMap = new Map(counts.map((c) => [c.tagId, c.value]));

  return NextResponse.json({
    tags: allTags.map((t) => ({
      ...t,
      articleCount: countMap.get(t.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi(request, "tags.manage");
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = tagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const tagId = crypto.randomUUID();
  const slug = await ensureUniqueTagSlug(parsed.data.slug || parsed.data.name);

  await db.insert(tags).values({
    id: tagId,
    name: parsed.data.name,
    slug,
  });

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "tag.create",
    entityType: "tag",
    entityId: tagId,
    summary: `Created tag "${parsed.data.name}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ id: tagId, name: parsed.data.name, slug }, { status: 201 });
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi(request, "tags.manage");
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const schema = tagSchema.extend({ id: z.string().uuid() });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const slug = await ensureUniqueTagSlug(parsed.data.slug || parsed.data.name, parsed.data.id);

  await db
    .update(tags)
    .set({ name: parsed.data.name, slug })
    .where(eq(tags.id, parsed.data.id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "tag.update",
    entityType: "tag",
    entityId: parsed.data.id,
    summary: `Updated tag "${parsed.data.name}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true, slug });
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi(request, "tags.manage");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing tag id" }, { status: 400 });

  const db = await getDb();
  await db.delete(tags).where(eq(tags.id, id));
  return NextResponse.json({ ok: true });
}
