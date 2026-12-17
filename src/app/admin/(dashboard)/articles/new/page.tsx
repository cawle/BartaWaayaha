import { asc, eq } from "drizzle-orm";
import { admins, categories, tags } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { hasPermission } from "@/lib/auth/rbac";
import { requireAdmin } from "@/lib/auth/session";
import { EMPTY_TIPTAP_DOC } from "@/lib/tiptap";
import { ArticleEditorWorkspace } from "@/components/admin/article-editor-workspace";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const admin = await requireAdmin("articles.create");
  const db = await getDb();

  const [categoryRows, tagRows, authorRows] = await Promise.all([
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
        authorId: admin.id,
        primaryCategoryId: null,
        featuredMediaId: null,
        featuredImageUrl: null,
        title: "",
        slug: "",
        excerpt: "",
        contentJson: JSON.stringify(EMPTY_TIPTAP_DOC),
        status: "draft",
        scheduledFor: null,
        isFeatured: false,
        isEditorsPick: false,
        allowComments: true,
        seoTitle: null,
        seoDescription: null,
        canonicalUrl: null,
        tagIds: [],
        revisions: [],
      }}
      options={{ categories: categoryRows, tags: tagRows, authors: authorRows }}
      canPublish={hasPermission(admin.role, "articles.publish")}
      canDelete={hasPermission(admin.role, "articles.delete")}
      canEditAnyAuthor={hasPermission(admin.role, "articles.edit_any")}
    />
  );
}
