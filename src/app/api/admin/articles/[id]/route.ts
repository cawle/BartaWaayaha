import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { media, posts, postTags, revisions, type PostStatus } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { hasPermission } from "@/lib/auth/rbac";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";
import { computeContentStats, slugifyText } from "@/lib/tiptap";

const patchArticleSchema = z.object({
  primaryCategoryId: z.string().uuid().nullable().optional(),
  featuredMediaId: z.string().uuid().nullable().optional(),
  authorId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Title is required").max(250).optional(),
  slug: z.string().trim().max(250).optional(),
  excerpt: z.string().max(1000).optional(),
  contentJson: z.string().min(2).optional(),
  status: z.enum(["draft", "scheduled", "published", "archived"]).optional(),
  scheduledFor: z.string().nullable().optional(),
  isFeatured: z.boolean().optional(),
  isEditorsPick: z.boolean().optional(),
  allowComments: z.boolean().optional(),
  seoTitle: z.string().max(200).nullable().optional(),
  seoDescription: z.string().max(400).nullable().optional(),
  canonicalUrl: z.string().max(500).nullable().optional(),
  tagIds: z.array(z.string().uuid()).optional(),
  createRevision: z.boolean().optional(),
  changeSummary: z.string().max(200).optional(),
});

async function ensureUniqueSlug(desiredSlug: string, excludePostId: string): Promise<string> {
  const db = await getDb();
  const base = slugifyText(desiredSlug);
  let candidate = base;
  let counter = 1;

  while (counter < 50) {
    const existing = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, candidate))
      .limit(1);

    const row = existing[0];
    if (!row || row.id === excludePostId) {
      return candidate;
    }
    counter += 1;
    candidate = `${base}-${counter}`;
  }

  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "articles.read");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();

  const [post] = await db
    .select({
      id: posts.id,
      authorId: posts.authorId,
      primaryCategoryId: posts.primaryCategoryId,
      featuredMediaId: posts.featuredMediaId,
      featuredImageUrl: media.url,
      title: posts.title,
      slug: posts.slug,
      excerpt: posts.excerpt,
      contentJson: posts.contentJson,
      wordCount: posts.wordCount,
      readingTimeMinutes: posts.readingTimeMinutes,
      status: posts.status,
      publishedAt: posts.publishedAt,
      scheduledFor: posts.scheduledFor,
      isFeatured: posts.isFeatured,
      isEditorsPick: posts.isEditorsPick,
      allowComments: posts.allowComments,
      viewCount: posts.viewCount,
      seoTitle: posts.seoTitle,
      seoDescription: posts.seoDescription,
      canonicalUrl: posts.canonicalUrl,
      createdAt: posts.createdAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(eq(posts.id, id))
    .limit(1);

  if (!post) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const [tagLinks, postRevisions] = await Promise.all([
    db.select({ tagId: postTags.tagId }).from(postTags).where(eq(postTags.postId, id)),
    db
      .select({
        id: revisions.id,
        versionNumber: revisions.versionNumber,
        title: revisions.title,
        snapshotJson: revisions.snapshotJson,
        changeSummary: revisions.changeSummary,
        createdAt: revisions.createdAt,
      })
      .from(revisions)
      .where(and(eq(revisions.entityType, "post"), eq(revisions.entityId, id)))
      .orderBy(desc(revisions.versionNumber))
      .limit(20),
  ]);

  return NextResponse.json({
    article: {
      ...post,
      tagIds: tagLinks.map((t) => t.tagId),
      revisions: postRevisions,
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "articles.edit_own");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();

  const [existing] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const canEditAny = hasPermission(guard.admin.role, "articles.edit_any");
  if (!canEditAny && existing.authorId !== guard.admin.id) {
    return NextResponse.json(
      { error: "You can only edit your own articles" },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = patchArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const canPublish = hasPermission(guard.admin.role, "articles.publish");

  const nextTitle = data.title?.trim() ?? existing.title;
  const nextSlug =
    data.slug !== undefined || data.title !== undefined
      ? await ensureUniqueSlug(data.slug || nextTitle, id)
      : existing.slug;
  const nextContentJson = data.contentJson ?? existing.contentJson;
  const stats = computeContentStats(nextContentJson);

  let safeStatus: PostStatus = data.status ?? existing.status;
  if ((safeStatus === "published" || safeStatus === "scheduled") && !canPublish) {
    safeStatus = existing.status === "published" ? "published" : "draft";
  }

  const nextScheduledStr =
    data.scheduledFor !== undefined
      ? data.scheduledFor
      : existing.scheduledFor
        ? existing.scheduledFor.toISOString()
        : null;

  if (safeStatus === "scheduled" && !nextScheduledStr) {
    return NextResponse.json(
      { error: "Please select a schedule date and time" },
      { status: 400 }
    );
  }

  const now = new Date();
  const publishedAt =
    safeStatus === "published"
      ? existing.publishedAt ?? now
      : safeStatus === "draft"
        ? null
        : existing.publishedAt;

  await db
    .update(posts)
    .set({
      primaryCategoryId:
        data.primaryCategoryId !== undefined ? data.primaryCategoryId : existing.primaryCategoryId,
      featuredMediaId:
        data.featuredMediaId !== undefined ? data.featuredMediaId : existing.featuredMediaId,
      authorId:
        canEditAny && data.authorId !== undefined ? data.authorId : existing.authorId,
      title: nextTitle,
      slug: nextSlug,
      excerpt: data.excerpt !== undefined ? data.excerpt : existing.excerpt,
      contentJson: nextContentJson,
      wordCount: stats.wordCount,
      readingTimeMinutes: stats.readingTimeMinutes,
      status: safeStatus,
      publishedAt,
      scheduledFor:
        safeStatus === "scheduled" && nextScheduledStr ? new Date(nextScheduledStr) : null,
      isFeatured: data.isFeatured !== undefined ? data.isFeatured : existing.isFeatured,
      isEditorsPick:
        data.isEditorsPick !== undefined ? data.isEditorsPick : existing.isEditorsPick,
      allowComments:
        data.allowComments !== undefined ? data.allowComments : existing.allowComments,
      seoTitle: data.seoTitle !== undefined ? data.seoTitle : existing.seoTitle,
      seoDescription:
        data.seoDescription !== undefined ? data.seoDescription : existing.seoDescription,
      canonicalUrl: data.canonicalUrl !== undefined ? data.canonicalUrl : existing.canonicalUrl,
    })
    .where(eq(posts.id, id));

  if (data.tagIds) {
    await db.delete(postTags).where(eq(postTags.postId, id));
    for (const tagId of data.tagIds) {
      await db.insert(postTags).values({ postId: id, tagId });
    }
  }

  if (data.createRevision !== false) {
    const [latestRev] = await db
      .select({ versionNumber: revisions.versionNumber })
      .from(revisions)
      .where(and(eq(revisions.entityType, "post"), eq(revisions.entityId, id)))
      .orderBy(desc(revisions.versionNumber))
      .limit(1);

    const nextVersion = (latestRev?.versionNumber ?? 0) + 1;
    await db.insert(revisions).values({
      entityType: "post",
      entityId: id,
      versionNumber: nextVersion,
      title: nextTitle,
      snapshotJson: nextContentJson,
      changeSummary: data.changeSummary ?? `Saved (${safeStatus})`,
      createdById: guard.admin.id,
    });
  }

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "article.update",
    entityType: "post",
    entityId: id,
    summary: `Updated article "${nextTitle}" (${safeStatus})`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true, id, slug: nextSlug, status: safeStatus });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi(request, "articles.delete");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const db = await getDb();

  const [existing] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  await db.delete(posts).where(eq(posts.id, id));

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "article.delete",
    entityType: "post",
    entityId: id,
    summary: `Deleted article "${existing.title}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ ok: true });
}
