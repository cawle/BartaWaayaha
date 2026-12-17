import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { analyticsEvents, posts } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";

const viewSchema = z.object({
  postId: z.string().uuid(),
  path: z.string().min(1).max(300),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = viewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid view payload" }, { status: 400 });
  }

  try {
    const db = await getDb();
    const [post] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.id, parsed.data.postId), eq(posts.status, "published")))
      .limit(1);

    if (!post) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const ua = (request.headers.get("user-agent") ?? "").toLowerCase();
    const deviceType = /mobile|android|iphone/.test(ua)
      ? "mobile"
      : /ipad|tablet/.test(ua)
        ? "tablet"
        : ua
          ? "desktop"
          : "unknown";

    await Promise.all([
      db
        .update(posts)
        .set({ viewCount: sql`${posts.viewCount} + 1` })
        .where(eq(posts.id, post.id)),
      db.insert(analyticsEvents).values({
        eventType: "post_view",
        path: parsed.data.path,
        postId: post.id,
        referrer: request.headers.get("referer")?.slice(0, 300) ?? null,
        deviceType,
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
