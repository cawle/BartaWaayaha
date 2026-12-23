"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Search, ShieldAlert, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

interface AdminCommentRow {
  id: string;
  postId: string;
  postTitle: string;
  postSlug: string;
  authorName: string;
  authorEmail: string;
  body: string;
  status: "pending" | "approved" | "spam" | "rejected";
  createdAt: string;
}

function CommentStatusBadge({ status }: { status: string }) {
  const cls =
    status === "approved"
      ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : status === "pending"
        ? "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "border-destructive/30 bg-destructive/10 text-destructive";

  return (
    <span className={`inline-block border px-2 py-0.5 font-mono text-[10px] uppercase ${cls}`}>
      {status}
    </span>
  );
}

export function CommentsManager() {
  const { toast } = useToast();
  const [items, setItems] = useState<AdminCommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminCommentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/comments?${params.toString()}`);
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Failed to fetch comments (${res.status})`);
      }
      const data = (await res.json()) as { comments: AdminCommentRow[] };
      setItems(data.comments ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load comments";
      setLoadError(msg);
      toast({ title: "Could not load comments", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadComments();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadComments]);

  const updateStatus = async (id: string, status: "approved" | "rejected" | "spam") => {
    try {
      const res = await fetch(`/api/admin/comments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast({ title: `Comment marked as ${status}`, variant: "success" });
      await loadComments();
    } catch {
      toast({ title: "Could not update comment", variant: "error" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/comments/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast({ title: "Comment deleted", variant: "success" });
      setDeleteTarget(null);
      await loadComments();
    } catch {
      toast({ title: "Could not delete comment", variant: "error" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
          Reader Moderation
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Comments</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review, approve, reject, or delete reader comments submitted on published articles.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search author, email, comment text, or article..."
            className="ps-9"
          />
        </div>
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-44"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="spam">Spam</option>
        </Select>
      </div>

      <div className="border border-border bg-card">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Loading comments...</div>
        ) : loadError ? (
          <div className="p-10 text-center text-sm text-destructive">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void loadComments()}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No comments match your current filters.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <article key={item.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-medium text-foreground">{item.authorName}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {item.authorEmail}
                      </span>
                      <CommentStatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      On{" "}
                      <Link
                        href={`/articles/${item.postSlug}`}
                        target="_blank"
                        className="font-medium text-accent hover:underline"
                      >
                        {item.postTitle}
                      </Link>{" "}
                      &middot; {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.status !== "approved" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatus(item.id, "approved")}
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Approve</span>
                      </Button>
                    )}
                    {item.status !== "rejected" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatus(item.id, "rejected")}
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    )}
                    {item.status !== "spam" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => updateStatus(item.id, "spam")}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>Spam</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>

                <p className="whitespace-pre-line border-s-2 border-border ps-4 text-sm leading-relaxed text-foreground/90">
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Comment"
        message={`Permanently delete the comment by "${deleteTarget?.authorName ?? ""}"?`}
        confirmLabel="Delete Comment"
      />
    </div>
  );
}
