import { NextResponse } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { activityLogs, comments, posts } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { requireAdminApi } from "@/lib/auth/session";

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "dashboard.view");
  if (!guard.ok) return guard.response;

  const db = await getDb();
  const [[pendingComments], [scheduledPosts], recentLogs] = await Promise.all([
    db.select({ value: count() }).from(comments).where(eq(comments.status, "pending")),
    db.select({ value: count() }).from(posts).where(eq(posts.status, "scheduled")),
    db
      .select({
        id: activityLogs.id,
        action: activityLogs.action,
        summary: activityLogs.summary,
        createdAt: activityLogs.createdAt,
      })
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(6),
  ]);

  return NextResponse.json({
    pendingComments: pendingComments?.value ?? 0,
    scheduledPosts: scheduledPosts?.value ?? 0,
    recentLogs,
  });
}
