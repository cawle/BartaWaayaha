import { and, asc, count, desc, eq, inArray, like, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { admins, categories, comments, media, posts, postTags, tags } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { resolveSlugCandidates } from "@/lib/tiptap";

type DbClient = Awaited<ReturnType<typeof getDb>>;

async function appendTaxonomyFilters(
  db: DbClient,
  conditions: SQL[],
  options?: { categorySlug?: string; tagSlug?: string }
): Promise<boolean> {
  if (options?.categorySlug) {
    const catCandidates = resolveSlugCandidates(options.categorySlug);
    if (catCandidates.length === 0) return false;
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(inArray(categories.slug, catCandidates))
      .limit(1);
    if (!cat) return false;
    conditions.push(eq(posts.primaryCategoryId, cat.id));
  }

  if (options?.tagSlug) {
    const tagCandidates = resolveSlugCandidates(options.tagSlug);
    if (tagCandidates.length === 0) return false;
    const [tagRow] = await db
      .select({ id: tags.id })
      .from(tags)
      .where(inArray(tags.slug, tagCandidates))
      .limit(1);
    if (!tagRow) return false;
    const linked = await db
      .select({ postId: postTags.postId })
      .from(postTags)
      .where(eq(postTags.tagId, tagRow.id));
    const ids = linked.map((l) => l.postId);
    if (ids.length === 0) return false;
    conditions.push(inArray(posts.id, ids));
  }

  return true;
}

export interface PublishedArticleSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  readingTimeMinutes: number;
  wordCount: number;
  publishedAt: Date | null;
  isFeatured: boolean;
  isEditorsPick: boolean;
  viewCount: number;
  authorName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  categoryColor: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
}

export interface PublishedCategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string | null;
  imageUrl: string | null;
  articleCount: number;
}

export interface PublishedTagSummary {
  id: string;
  name: string;
  slug: string;
}

export interface PublicCommentItem {
  id: string;
  authorName: string;
  body: string;
  createdAt: Date;
}

export interface PublishedArticleDetail extends PublishedArticleSummary {
  contentJson: string;
  allowComments: boolean;
  authorBio: string | null;
  featuredImageCaption: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  tags: PublishedTagSummary[];
  comments: PublicCommentItem[];
}

/**
 * Check whether the D1 database binding and simplified schema are reachable.
 */
export async function checkPublicDatabaseReady(): Promise<{
  ready: boolean;
  errorMessage: string | null;
}> {
  try {
    const db = await getDb();
    await db.select({ id: posts.id }).from(posts).limit(1);
    return { ready: true, errorMessage: null };
  } catch (err) {
    console.error("D1 public database readiness check failed:", err);
    return {
      ready: false,
      errorMessage:
        "Unable to connect to the article database. Ensure Cloudflare D1 is bound as DB and migrations are applied.",
    };
  }
}

/**
 * Automatically publish any scheduled articles whose scheduledFor timestamp has passed.
 */
export async function publishDueScheduledPosts(): Promise<void> {
  try {
    const db = await getDb();
    const now = new Date();
    const due = await db
      .select({ id: posts.id, scheduledFor: posts.scheduledFor })
      .from(posts)
      .where(and(eq(posts.status, "scheduled"), lte(posts.scheduledFor, now)));

    for (const item of due) {
      await db
        .update(posts)
        .set({
          status: "published",
          publishedAt: item.scheduledFor ?? now,
        })
        .where(eq(posts.id, item.id));
    }
  } catch (err) {
    console.error("Failed promoting scheduled posts:", err);
  }
}

export async function getPublishedArticles(options?: {
  limit?: number;
  offset?: number;
  categorySlug?: string;
  tagSlug?: string;
}): Promise<PublishedArticleSummary[]> {
  const limit = options?.limit ?? 12;
  const offset = options?.offset ?? 0;

  try {
    await publishDueScheduledPosts();
    const db = await getDb();

    const conditions: SQL[] = [eq(posts.status, "published")];
    if (!(await appendTaxonomyFilters(db, conditions, options))) {
      return [];
    }

    const rows = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        readingTimeMinutes: posts.readingTimeMinutes,
        wordCount: posts.wordCount,
        publishedAt: posts.publishedAt,
        isFeatured: posts.isFeatured,
        isEditorsPick: posts.isEditorsPick,
        viewCount: posts.viewCount,
        authorName: admins.name,
        categoryId: categories.id,
        categoryName: categories.name,
        categorySlug: categories.slug,
        categoryColor: categories.color,
        featuredImageUrl: media.url,
        featuredImageAlt: media.altText,
      })
      .from(posts)
      .leftJoin(admins, eq(posts.authorId, admins.id))
      .leftJoin(media, eq(posts.featuredMediaId, media.id))
      .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    return rows;
  } catch (err) {
    console.error("getPublishedArticles failed:", err);
    return [];
  }
}

export async function getPopularPublishedArticles(limit = 5): Promise<PublishedArticleSummary[]> {
  try {
    await publishDueScheduledPosts();
    const db = await getDb();

    const rows = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        readingTimeMinutes: posts.readingTimeMinutes,
        wordCount: posts.wordCount,
        publishedAt: posts.publishedAt,
        isFeatured: posts.isFeatured,
        isEditorsPick: posts.isEditorsPick,
        viewCount: posts.viewCount,
        authorName: admins.name,
        categoryId: categories.id,
        categoryName: categories.name,
        categorySlug: categories.slug,
        categoryColor: categories.color,
        featuredImageUrl: media.url,
        featuredImageAlt: media.altText,
      })
      .from(posts)
      .leftJoin(admins, eq(posts.authorId, admins.id))
      .leftJoin(media, eq(posts.featuredMediaId, media.id))
      .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
      .where(and(eq(posts.status, "published"), sql`${posts.viewCount} > 0`))
      .orderBy(desc(posts.viewCount), desc(posts.publishedAt))
      .limit(limit);

    return rows;
  } catch (err) {
    console.error("getPopularPublishedArticles failed:", err);
    return [];
  }
}

export async function getPublishedCategories(): Promise<PublishedCategorySummary[]> {
  try {
    const db = await getDb();
    const [cats, counts] = await Promise.all([
      db
        .select({
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
          description: categories.description,
          color: categories.color,
          imageUrl: media.url,
        })
        .from(categories)
        .leftJoin(media, eq(categories.imageMediaId, media.id))
        .orderBy(asc(categories.sortOrder), asc(categories.name)),
      db
        .select({ categoryId: posts.primaryCategoryId, value: count() })
        .from(posts)
        .where(eq(posts.status, "published"))
        .groupBy(posts.primaryCategoryId),
    ]);

    const countMap = new Map(counts.map((c) => [c.categoryId, c.value]));
    return cats.map((cat) => ({
      ...cat,
      articleCount: countMap.get(cat.id) ?? 0,
    }));
  } catch (err) {
    console.error("getPublishedCategories failed:", err);
    return [];
  }
}

export async function getCategoryBySlug(slug: string): Promise<PublishedCategorySummary | null> {
  const slugCandidates = resolveSlugCandidates(slug);
  if (slugCandidates.length === 0) return null;

  try {
    const db = await getDb();
    const [cat] = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        color: categories.color,
        imageUrl: media.url,
      })
      .from(categories)
      .leftJoin(media, eq(categories.imageMediaId, media.id))
      .where(inArray(categories.slug, slugCandidates))
      .limit(1);

    if (!cat) return null;

    const [countRow] = await db
      .select({ value: count() })
      .from(posts)
      .where(and(eq(posts.primaryCategoryId, cat.id), eq(posts.status, "published")));

    return {
      ...cat,
      articleCount: countRow?.value ?? 0,
    };
  } catch (err) {
    console.error("getCategoryBySlug failed:", err);
    return null;
  }
}

export async function getPublishedArticleBySlug(
  slug: string
): Promise<{ article: PublishedArticleDetail; related: PublishedArticleSummary[] } | null> {
  const slugCandidates = resolveSlugCandidates(slug);
  if (slugCandidates.length === 0) return null;

  try {
    await publishDueScheduledPosts();
    const db = await getDb();

    const [article] = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        contentJson: posts.contentJson,
        readingTimeMinutes: posts.readingTimeMinutes,
        wordCount: posts.wordCount,
        publishedAt: posts.publishedAt,
        isFeatured: posts.isFeatured,
        isEditorsPick: posts.isEditorsPick,
        allowComments: posts.allowComments,
        viewCount: posts.viewCount,
        authorName: admins.name,
        authorBio: admins.bio,
        categoryId: categories.id,
        categoryName: categories.name,
        categorySlug: categories.slug,
        categoryColor: categories.color,
        featuredImageUrl: media.url,
        featuredImageAlt: media.altText,
        featuredImageCaption: media.caption,
        seoTitle: posts.seoTitle,
        seoDescription: posts.seoDescription,
        canonicalUrl: posts.canonicalUrl,
      })
      .from(posts)
      .leftJoin(admins, eq(posts.authorId, admins.id))
      .leftJoin(media, eq(posts.featuredMediaId, media.id))
      .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
      .where(and(inArray(posts.slug, slugCandidates), eq(posts.status, "published")))
      .limit(1);

    if (!article) return null;

    const [tagRows, approvedComments, sameCategoryRelated] = await Promise.all([
      db
        .select({
          id: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(eq(postTags.postId, article.id))
        .orderBy(asc(tags.name)),
      db
        .select({
          id: comments.id,
          authorName: comments.authorName,
          body: comments.body,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .where(and(eq(comments.postId, article.id), eq(comments.status, "approved")))
        .orderBy(asc(comments.createdAt)),
      db
        .select({
          id: posts.id,
          title: posts.title,
          slug: posts.slug,
          excerpt: posts.excerpt,
          readingTimeMinutes: posts.readingTimeMinutes,
          wordCount: posts.wordCount,
          publishedAt: posts.publishedAt,
          isFeatured: posts.isFeatured,
          isEditorsPick: posts.isEditorsPick,
          viewCount: posts.viewCount,
          authorName: admins.name,
          categoryId: categories.id,
          categoryName: categories.name,
          categorySlug: categories.slug,
          categoryColor: categories.color,
          featuredImageUrl: media.url,
          featuredImageAlt: media.altText,
        })
        .from(posts)
        .leftJoin(admins, eq(posts.authorId, admins.id))
        .leftJoin(media, eq(posts.featuredMediaId, media.id))
        .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
        .where(
          and(
            eq(posts.status, "published"),
            ne(posts.id, article.id),
            article.categoryId ? eq(posts.primaryCategoryId, article.categoryId) : undefined
          )
        )
        .orderBy(desc(posts.publishedAt))
        .limit(3),
    ]);

    let related = sameCategoryRelated;
    if (related.length < 3) {
      const excludeIds = [article.id, ...related.map((r) => r.id)];
      const fallback = await db
        .select({
          id: posts.id,
          title: posts.title,
          slug: posts.slug,
          excerpt: posts.excerpt,
          readingTimeMinutes: posts.readingTimeMinutes,
          wordCount: posts.wordCount,
          publishedAt: posts.publishedAt,
          isFeatured: posts.isFeatured,
          isEditorsPick: posts.isEditorsPick,
          viewCount: posts.viewCount,
          authorName: admins.name,
          categoryId: categories.id,
          categoryName: categories.name,
          categorySlug: categories.slug,
          categoryColor: categories.color,
          featuredImageUrl: media.url,
          featuredImageAlt: media.altText,
        })
        .from(posts)
        .leftJoin(admins, eq(posts.authorId, admins.id))
        .leftJoin(media, eq(posts.featuredMediaId, media.id))
        .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
        .where(and(eq(posts.status, "published"), sql`${posts.id} NOT IN (${sql.join(excludeIds.map((id) => sql`${id}`), sql`, `)})`))
        .orderBy(desc(posts.publishedAt))
        .limit(3 - related.length);
      related = [...related, ...fallback];
    }

    return {
      article: {
        ...article,
        tags: tagRows,
        comments: approvedComments,
      },
      related,
    };
  } catch (err) {
    console.error("getPublishedArticleBySlug failed:", err);
    return null;
  }
}

export async function searchPublishedArticles(
  query: string,
  options?: { categorySlug?: string; tagSlug?: string; limit?: number }
): Promise<PublishedArticleSummary[]> {
  const trimmed = query.trim();
  const limit = options?.limit ?? 24;

  try {
    await publishDueScheduledPosts();
    const db = await getDb();

    const conditions: SQL[] = [eq(posts.status, "published")];

    if (trimmed) {
      const pattern = `%${trimmed}%`;
      conditions.push(
        or(
          like(posts.title, pattern),
          like(posts.excerpt, pattern),
          like(posts.contentJson, pattern),
          like(posts.slug, pattern)
        )!
      );
    }

    if (!(await appendTaxonomyFilters(db, conditions, options))) {
      return [];
    }

    if (!trimmed && !options?.categorySlug && !options?.tagSlug) {
      return [];
    }

    const rows = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        readingTimeMinutes: posts.readingTimeMinutes,
        wordCount: posts.wordCount,
        publishedAt: posts.publishedAt,
        isFeatured: posts.isFeatured,
        isEditorsPick: posts.isEditorsPick,
        viewCount: posts.viewCount,
        authorName: admins.name,
        categoryId: categories.id,
        categoryName: categories.name,
        categorySlug: categories.slug,
        categoryColor: categories.color,
        featuredImageUrl: media.url,
        featuredImageAlt: media.altText,
      })
      .from(posts)
      .leftJoin(admins, eq(posts.authorId, admins.id))
      .leftJoin(media, eq(posts.featuredMediaId, media.id))
      .leftJoin(categories, eq(posts.primaryCategoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
      .limit(limit);

    return rows;
  } catch (err) {
    console.error("searchPublishedArticles failed:", err);
    return [];
  }
}

export async function getPublishedTags(): Promise<PublishedTagSummary[]> {
  try {
    const db = await getDb();
    return await db
      .select({ id: tags.id, name: tags.name, slug: tags.slug })
      .from(tags)
      .orderBy(asc(tags.name));
  } catch (err) {
    console.error("getPublishedTags failed:", err);
    return [];
  }
}
