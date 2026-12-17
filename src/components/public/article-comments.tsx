"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface CommentItem {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export function ArticleComments({
  postId,
  allowComments,
  initialComments,
}: {
  postId: string;
  allowComments: boolean;
  initialComments: CommentItem[];
}) {
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/public/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId,
          authorName,
          authorEmail,
          body,
          website,
        }),
      });

      const data = (await res.json()) as {
        id?: string;
        status?: string;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Unable to submit comment." });
        return;
      }

      if (data.status === "approved" && data.id) {
        setComments((prev) => [
          ...prev,
          {
            id: data.id!,
            authorName: authorName.trim(),
            body: body.trim(),
            createdAt: new Date().toISOString(),
          },
        ]);
      }

      setAuthorName("");
      setAuthorEmail("");
      setBody("");
      setFeedback({
        type: "success",
        text: data.message ?? "Comment submitted.",
      });
    } catch {
      setFeedback({ type: "error", text: "Network error while submitting comment." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Reader discussion" className="mt-14 border-t border-border pt-10">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-2xl font-semibold tracking-tight">
          Reader Discussion ({comments.length})
        </h2>
      </div>

      {comments.length > 0 ? (
        <div className="mt-6 divide-y divide-border border-y border-border">
          {comments.map((comment) => (
            <article key={comment.id} className="py-5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">{comment.authorName}</span>
                <time
                  dateTime={comment.createdAt}
                  className="font-mono text-muted-foreground"
                >
                  {new Date(comment.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {comment.body}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          No comments yet. Share a thoughtful perspective below.
        </p>
      )}

      {allowComments ? (
        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-4 border border-border bg-card p-6"
        >
          <h3 className="font-serif text-lg font-semibold">Leave a Comment</h3>

          {feedback && (
            <div
              role="status"
              className={
                feedback.type === "error"
                  ? "border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
                  : "border border-emerald-600/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
              }
            >
              {feedback.text}
            </div>
          )}

          {/* Honeypot field */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="comment-name" className="text-xs font-medium text-foreground">
                Name
              </label>
              <Input
                id="comment-name"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="comment-email" className="text-xs font-medium text-foreground">
                Email (kept private)
              </label>
              <Input
                id="comment-email"
                type="email"
                required
                maxLength={160}
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="comment-body" className="text-xs font-medium text-foreground">
              Comment
            </label>
            <Textarea
              id="comment-body"
              required
              minLength={3}
              maxLength={2000}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your comment..."
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={submitting} variant="default">
              {submitting ? "Submitting..." : "Post Comment"}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-6 text-xs text-muted-foreground">
          Comments are closed for this article.
        </p>
      )}
    </section>
  );
}
