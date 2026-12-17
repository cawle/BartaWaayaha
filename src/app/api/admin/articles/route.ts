import { NextResponse } from "next/server";
import { and, desc, eq, gte, like, lte, or } from "drizzle-orm";
import { z } from "zod";
import {
  admins,
  categories,
  media,
  posts,
  postTags,
  revisions,
  type PostStatus,
} from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { hasPermission } from "@/lib/auth/rbac";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";
import { publishDueScheduledPosts } from "@/lib/queries/public";
import { computeContentStats, EMPTY_TIPTAP_DOC, slugifyText } from "@/lib/tiptap";

const createArticleSchema = z.object({
  duplicateFromPostId: z.string().uuid().optional(),
  primaryCategoryId: z.string().uuid().nullable().optional(),
  featuredMediaId: z.string().uuid().nullable().optional(),
  authorId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1, "Title is required").max(250).optional(),
  slug: z.string().trim().max(250).optional(),
  excerpt: z.string().max(1000).default(""),
  contentJson: z.string().min(2).default(JSON.stringify(EMPTY_TIPTAP_DOC)),
  status: z.enum(["draft", "scheduled", "published", "archived"]).default("draft"),
  scheduledFor: z.string().nullable().optional(),
  isFeatured: z.boolean().default(false),
  isEditorsPick: z.boolean().default(false),
  allowComments: z.boolean().default(true),
  seoTitle: z.string().max(200).nullable().optional(),
  seoDescription: z.string().max(400).nullable().optional(),
  canonicalUrl: z.string().max(500).nullable().optional(),
  tagIds: z.array(z.string().uuid()).default([]),
});

async function ensureUniqueSlug(desiredSlug: string, excludePostId?: string): Promise<string> {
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

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "articles.read");
  if (!guard.ok) return guard.response;

  await publishDueScheduledPosts();

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const statusFilter = searchParams.get("status") ?? "all";
  const categoryId = searchParams.get("categoryId") ?? "all";
  const authorId = searchParams.get("authorId") ?? "all";
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");

  const db = await getDb();
  const conditions = [];

  if (statusFilter !== "all") {
    conditions.push(eq(posts.status, statusFilter as PostStatus));
  }
  if (categoryId !== "all") {
    conditions.push(eq(posts.primaryCategoryId, categoryId));
  }
  if (authorId !== "all") {
    conditions.push(eq(posts.authorId, authorId));
  }
  if (dateFrom) {
    const parsed = new Date(dateFrom);
    if (!Number.isNaN(parsed.getTime())) {
      conditions.push(gte(posts.createdAt, parsed));
    }
  }
  if (dateTo) {
    const parsed = new Date(dateTo);
    if (!Number.isNaN(parsed.getTime())) {
      parsed.setHours(23, 59, 59, 999);
      conditions.push(lte(posts.createdAt, parsed));
    }
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(like(posts.title, pattern), like(posts.slug, pattern), like(posts.excerpt, pattern))!
    );
  }

  const articles = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      excerpt: posts.excerpt,
      status: posts.status,
      publishedAt: posts.publishedAt,
      scheduledFor: posts.scheduledFor,
      authorId: posts.authorId,
      authorName: admins.name,
      primaryCategoryId: posts.primaryCategoryId,
      categoryName: categories.name,
      featuredMediaId: posts.featuredMediaId,
      featuredImageUrl: media.url,
      isFeatured: posts.isFeatured,
      isEditorsPick: posts.isEditorsPick,
      allowComments: posts.allowComments,
      viewCount: posts.viewCount,
      wordCount: posts.wordCount,
      readingTimeMinutes: posts.readingTimeMinutes,
      createdAt: posts.createdAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .leftJoin(admins, eq(posts.authorId, admins.id))
    .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(posts.updatedAt))
    .limit(100);

  return NextResponse.json({ articles });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi(request, "articles.create");
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const ip = await getClientIp();

  if (parsed.data.duplicateFromPostId) {
    const [source] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, parsed.data.duplicateFromPostId))
      .limit(1);

    if (!source) {
      return NextResponse.json({ error: "Source article not found" }, { status: 404 });
    }

    const sourceTags = await db
      .select({ tagId: postTags.tagId })
      .from(postTags)
      .where(eq(postTags.postId, source.id));

    const newPostId = crypto.randomUUID();
    const copySlug = await ensureUniqueSlug(`${source.slug}-copy`);

    await db.insert(posts).values({
      id: newPostId,
      authorId: guard.admin.id,
      primaryCategoryId: source.primaryCategoryId,
      featuredMediaId: source.featuredMediaId,
      title: `${source.title} (Copy)`,
      slug: copySlug,
      excerpt: source.excerpt,
      contentJson: source.contentJson,
      wordCount: source.wordCount,
      readingTimeMinutes: source.readingTimeMinutes,
      status: "draft",
      isFeatured: false,
      isEditorsPick: false,
      allowComments: source.allowComments,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      canonicalUrl: source.canonicalUrl,
    });

    for (const t of sourceTags) {
      await db.insert(postTags).values({ postId: newPostId, tagId: t.tagId });
    }

    await db.insert(revisions).values({
      entityType: "post",
      entityId: newPostId,
      versionNumber: 1,
      title: `${source.title} (Copy)`,
      snapshotJson: source.contentJson,
      changeSummary: "Duplicated from existing article",
      createdById: guard.admin.id,
    });

    await logAdminActivity({
      adminId: guard.admin.id,
      action: "article.duplicate",
      entityType: "post",
      entityId: newPostId,
      summary: `Duplicated article "${source.title}"`,
      ipAddress: ip,
    });

    return NextResponse.json({ id: newPostId }, { status: 201 });
  }

  const title = parsed.data.title?.trim();
  if (!title) {
    return NextResponse.json({ error: "Article title is required" }, { status: 400 });
  }

  const canPublish = hasPermission(guard.admin.role, "articles.publish");
  const requestedStatus = parsed.data.status;
  const safeStatus: PostStatus =
    (requestedStatus === "published" || requestedStatus === "scheduled") && !canPublish
      ? "draft"
      : requestedStatus;

  if (safeStatus === "scheduled" && !parsed.data.scheduledFor) {
    return NextResponse.json(
      { error: "Please select a schedule date and time" },
      { status: 400 }
    );
  }

  const newPostId = crypto.randomUUID();
  const slug = await ensureUniqueSlug(parsed.data.slug || title);
  const stats = computeContentStats(parsed.data.contentJson);
  const now = new Date();
  const effectiveAuthorId =
    hasPermission(guard.admin.role, "articles.edit_any") && parsed.data.authorId
      ? parsed.data.authorId
      : guard.admin.id;

  await db.insert(posts).values({
    id: newPostId,
    authorId: effectiveAuthorId,
    primaryCategoryId: parsed.data.primaryCategoryId ?? null,
    featuredMediaId: parsed.data.featuredMediaId ?? null,
    title,
    slug,
    excerpt: parsed.data.excerpt,
    contentJson: parsed.data.contentJson,
    wordCount: stats.wordCount,
    readingTimeMinutes: stats.readingTimeMinutes,
    status: safeStatus,
    publishedAt: safeStatus === "published" ? now : null,
    scheduledFor:
      safeStatus === "scheduled" && parsed.data.scheduledFor
        ? new Date(parsed.data.scheduledFor)
        : null,
    isFeatured: parsed.data.isFeatured,
    isEditorsPick: parsed.data.isEditorsPick,
    allowComments: parsed.data.allowComments,
    seoTitle: parsed.data.seoTitle ?? null,
    seoDescription: parsed.data.seoDescription ?? null,
    canonicalUrl: parsed.data.canonicalUrl ?? null,
  });

  for (const tagId of parsed.data.tagIds) {
    await db.insert(postTags).values({ postId: newPostId, tagId });
  }

  await db.insert(revisions).values({
    entityType: "post",
    entityId: newPostId,
    versionNumber: 1,
    title,
    snapshotJson: parsed.data.contentJson,
    changeSummary: `Initial version (${safeStatus})`,
    createdById: guard.admin.id,
  });

  await logAdminActivity({
    adminId: guard.admin.id,
    action: "article.create",
    entityType: "post",
    entityId: newPostId,
    summary: `Created article "${title}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ id: newPostId, slug, status: safeStatus }, { status: 201 });
}
