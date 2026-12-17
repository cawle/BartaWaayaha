import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { comments, posts } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";
import { getClientIp } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";

const commentSchema = z.object({
  postId: z.string().uuid(),
  authorName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  authorEmail: z.string().trim().email("Please enter a valid email address").max(160),
  body: z.string().trim().min(3, "Comment must be at least 3 characters").max(2000),
  website: z.string().optional(), // honeypot
});

async function hashIp(ip: string): Promise<string> {
  const encoded = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  // Silently accept and drop obvious bot honeypot submissions
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
  }

  try {
    const db = await getDb();
    const [post] = await db
      .select({ id: posts.id, allowComments: posts.allowComments })
      .from(posts)
      .where(and(eq(posts.id, parsed.data.postId), eq(posts.status, "published")))
      .limit(1);

    if (!post) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    if (!post.allowComments) {
      return NextResponse.json({ error: "Comments are closed for this article" }, { status: 403 });
    }

    const [settings, ip] = await Promise.all([getSiteSettings(), getClientIp()]);
    const ipHash = await hashIp(ip);
    const status = settings.moderateComments ? "pending" : "approved";

    const id = crypto.randomUUID();
    await db.insert(comments).values({
      id,
      postId: post.id,
      authorName: parsed.data.authorName,
      authorEmail: parsed.data.authorEmail,
      body: parsed.data.body,
      status,
      ipHash,
    });

    return NextResponse.json(
      {
        ok: true,
        id,
        status,
        message:
          status === "approved"
            ? "Your comment has been published."
            : "Thank you. Your comment has been submitted and is awaiting moderation.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Could not submit comment" }, { status: 500 });
  }
}
