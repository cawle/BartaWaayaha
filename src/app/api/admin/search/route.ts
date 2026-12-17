import { NextResponse } from "next/server";
import { desc, like, or } from "drizzle-orm";
import { categories, media, posts, tags } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { requireAdminApi } from "@/lib/auth/session";

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "dashboard.view");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();
  if (!query) {
    return NextResponse.json({ results: [] });
  }

  const pattern = `%${query}%`;
  const db = await getDb();

  const [postRows, categoryRows, tagRows, fileRows] = await Promise.all([
    db
      .select({
        id: posts.id,
        title: posts.title,
        status: posts.status,
      })
      .from(posts)
      .where(or(like(posts.title, pattern), like(posts.slug, pattern)))
      .orderBy(desc(posts.updatedAt))
      .limit(6),
    db
      .select({
        id: categories.id,
        title: categories.name,
        slug: categories.slug,
      })
      .from(categories)
      .where(like(categories.name, pattern))
      .limit(4),
    db
      .select({
        id: tags.id,
        title: tags.name,
      })
      .from(tags)
      .where(like(tags.name, pattern))
      .limit(4),
    db
      .select({
        id: media.id,
        title: media.originalFilename,
        mimeType: media.mimeType,
      })
      .from(media)
      .where(or(like(media.originalFilename, pattern), like(media.altText, pattern)))
      .orderBy(desc(media.createdAt))
      .limit(4),
  ]);

  const results = [
    ...postRows.map((p) => ({
      type: "article" as const,
      id: p.id,
      title: p.title,
      meta: p.status,
      href: `/admin/articles/${p.id}`,
    })),
    ...categoryRows.map((c) => ({
      type: "category" as const,
      id: c.id,
      title: c.title,
      meta: c.slug,
      href: "/admin/categories",
    })),
    ...tagRows.map((t) => ({
      type: "tag" as const,
      id: t.id,
      title: t.title,
      meta: "tag",
      href: "/admin/tags",
    })),
    ...fileRows.map((m) => ({
      type: "media" as const,
      id: m.id,
      title: m.title,
      meta: m.mimeType,
      href: "/admin/media",
    })),
  ];

  return NextResponse.json({ results });
}
