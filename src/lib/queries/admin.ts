import { count, desc, eq, sql } from "drizzle-orm";
import { categories, comments, posts } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { publishDueScheduledPosts } from "@/lib/queries/public";

export interface AdminOverviewData {
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  scheduledArticles: number;
  totalCategories: number;
  totalComments: number;
  pendingComments: number;
  recentArticles: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    createdAt: Date;
    publishedAt: Date | null;
  }>;
  recentlyUpdatedArticles: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
    updatedAt: Date;
  }>;
  popularArticles: Array<{
    id: string;
    title: string;
    slug: string;
    viewCount: number;
  }>;
}

export async function getAdminOverviewData(): Promise<AdminOverviewData> {
  await publishDueScheduledPosts();
  const db = await getDb();

  const [
    [totalArticlesRow],
    [categoryRow],
    [commentRow],
    [pendingCommentRow],
    statusCounts,
    recentArticles,
    recentlyUpdatedArticles,
    popularArticles,
  ] = await Promise.all([
    db.select({ value: count() }).from(posts),
    db.select({ value: count() }).from(categories),
    db.select({ value: count() }).from(comments),
    db.select({ value: count() }).from(comments).where(eq(comments.status, "pending")),
    db
      .select({
        status: posts.status,
        value: count(),
      })
      .from(posts)
      .groupBy(posts.status),
    db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        status: posts.status,
        createdAt: posts.createdAt,
        publishedAt: posts.publishedAt,
      })
      .from(posts)
      .orderBy(desc(posts.createdAt))
      .limit(6),
    db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        status: posts.status,
        updatedAt: posts.updatedAt,
      })
      .from(posts)
      .orderBy(desc(posts.updatedAt))
      .limit(6),
    db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        viewCount: posts.viewCount,
      })
      .from(posts)
      .where(sql`${posts.status} = 'published' AND ${posts.viewCount} > 0`)
      .orderBy(desc(posts.viewCount), desc(posts.publishedAt))
      .limit(6),
  ]);

  let publishedArticles = 0;
  let draftArticles = 0;
  let scheduledArticles = 0;

  for (const row of statusCounts) {
    if (row.status === "published") publishedArticles = row.value;
    else if (row.status === "draft") draftArticles = row.value;
    else if (row.status === "scheduled") scheduledArticles = row.value;
  }

  return {
    totalArticles: totalArticlesRow?.value ?? 0,
    publishedArticles,
    draftArticles,
    scheduledArticles,
    totalCategories: categoryRow?.value ?? 0,
    totalComments: commentRow?.value ?? 0,
    pendingComments: pendingCommentRow?.value ?? 0,
    recentArticles,
    recentlyUpdatedArticles,
    popularArticles,
  };
}
