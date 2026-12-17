import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { admins, categories, media, posts, postTags, revisions, tags } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { hasPermission } from "@/lib/auth/rbac";
import { requireAdmin } from "@/lib/auth/session";
import { ArticleEditorWorkspace } from "@/components/admin/article-editor-workspace";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdmin("articles.read");
  const { id } = await params;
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
      status: posts.status,
      scheduledFor: posts.scheduledFor,
      isFeatured: posts.isFeatured,
      isEditorsPick: posts.isEditorsPick,
      allowComments: posts.allowComments,
      seoTitle: posts.seoTitle,
      seoDescription: posts.seoDescription,
      canonicalUrl: posts.canonicalUrl,
    })
    .from(posts)
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(eq(posts.id, id))
    .limit(1);

  if (!post) {
    notFound();
  }

  const [tagLinks, postRevisions, categoryRows, tagRows, authorRows] = await Promise.all([
    db.select({ tagId: postTags.tagId }).from(postTags).where(eq(postTags.postId, id)),
    db
      .select()
      .from(revisions)
      .where(and(eq(revisions.entityType, "post"), eq(revisions.entityId, id)))
      .orderBy(desc(revisions.versionNumber))
      .limit(20),
    db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.name)),
    db.select({ id: tags.id, name: tags.name }).from(tags).orderBy(asc(tags.name)),
    db
      .select({ id: admins.id, name: admins.name })
      .from(admins)
      .where(eq(admins.isActive, true))
      .orderBy(asc(admins.name)),
  ]);

  return (
    <ArticleEditorWorkspace
      initialData={{
        ...post,
        scheduledFor: post.scheduledFor ? post.scheduledFor.toISOString() : null,
        tagIds: tagLinks.map((t) => t.tagId),
        revisions: postRevisions.map((r) => ({
          id: r.id,
          versionNumber: r.versionNumber,
          title: r.title,
          snapshotJson: r.snapshotJson,
          changeSummary: r.changeSummary,
          createdAt: r.createdAt.toISOString(),
        })),
      }}
      options={{ categories: categoryRows, tags: tagRows, authors: authorRows }}
      canPublish={hasPermission(admin.role, "articles.publish")}
      canDelete={hasPermission(admin.role, "articles.delete")}
      canEditAnyAuthor={hasPermission(admin.role, "articles.edit_any")}
    />
  );
}
