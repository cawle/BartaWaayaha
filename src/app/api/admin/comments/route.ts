import { NextResponse } from "next/server";
import { and, desc, eq, like, or } from "drizzle-orm";
import { comments, posts, type CommentStatus } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { requireAdminApi } from "@/lib/auth/session";

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "comments.moderate");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") ?? "all";
  const q = (searchParams.get("q") ?? "").trim();

  const db = await getDb();
  const conditions = [];

  if (statusFilter !== "all") {
    conditions.push(eq(comments.status, statusFilter as CommentStatus));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(comments.authorName, pattern),
        like(comments.authorEmail, pattern),
        like(comments.body, pattern),
        like(posts.title, pattern)
      )!
    );
  }

  const rows = await db
    .select({
      id: comments.id,
      postId: comments.postId,
      postTitle: posts.title,
      postSlug: posts.slug,
      authorName: comments.authorName,
      authorEmail: comments.authorEmail,
      body: comments.body,
      status: comments.status,
      createdAt: comments.createdAt,
    })
    .from(comments)
    .innerJoin(posts, eq(comments.postId, posts.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(comments.createdAt))
    .limit(120);

  return NextResponse.json({ comments: rows });
}
