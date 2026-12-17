import { asc, eq } from "drizzle-orm";
import { admins, categories } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { hasPermission } from "@/lib/auth/rbac";
import { requireAdmin } from "@/lib/auth/session";
import { ArticlesList } from "@/components/admin/articles-list";

export const dynamic = "force-dynamic";

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const admin = await requireAdmin("articles.read");
  const { status } = await searchParams;
  const db = await getDb();

  const [catRows, authorRows] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
      })
      .from(categories)
      .orderBy(asc(categories.name)),
    db
      .select({ id: admins.id, name: admins.name })
      .from(admins)
      .where(eq(admins.isActive, true))
      .orderBy(asc(admins.name)),
  ]);

  return (
    <ArticlesList
      categories={catRows}
      authors={authorRows}
      canCreate={hasPermission(admin.role, "articles.create")}
      canPublish={hasPermission(admin.role, "articles.publish")}
      canDelete={hasPermission(admin.role, "articles.delete")}
      initialStatus={status ?? "all"}
    />
  );
}
