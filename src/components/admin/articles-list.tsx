"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, FilePlus2, Pencil, Search, Send, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

interface ArticleListItem {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "scheduled" | "published" | "archived";
  publishedAt: string | null;
  scheduledFor: string | null;
  authorId: string | null;
  authorName: string | null;
  categoryName: string | null;
  isFeatured: boolean;
  isEditorsPick: boolean;
  viewCount: number;
  updatedAt: string;
}

interface ArticlesListProps {
  categories: Array<{ id: string; name: string }>;
  authors: Array<{ id: string; name: string }>;
  canCreate: boolean;
  canPublish: boolean;
  canDelete: boolean;
  initialStatus?: string;
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "published"
      ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : status === "scheduled"
        ? "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "border-border bg-secondary text-muted-foreground";
  return (
    <span className={`inline-block border px-2 py-0.5 font-mono text-[10px] uppercase ${cls}`}>
      {status}
    </span>
  );
}

export function ArticlesList({
  categories,
  authors,
  canCreate,
  canPublish,
  canDelete,
  initialStatus = "all",
}: ArticlesListProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [categoryId, setCategoryId] = useState("all");
  const [authorId, setAuthorId] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<ArticleListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryId !== "all") params.set("categoryId", categoryId);
      if (authorId !== "all") params.set("authorId", authorId);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/admin/articles?${params.toString()}`);
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Failed to fetch articles (${res.status})`);
      }
      const data = (await res.json()) as { articles: ArticleListItem[] };
      setArticles(data.articles ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load articles";
      setLoadError(msg);
      toast({ title: "Could not load articles", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, categoryId, authorId, dateFrom, dateTo, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadArticles();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadArticles]);

  const handleQuickStatus = async (article: ArticleListItem, nextStatus: "published" | "draft") => {
    try {
      const res = await fetch(`/api/admin/articles/${article.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          createRevision: false,
          changeSummary: nextStatus === "published" ? "Published from list" : "Unpublished to draft",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Status update failed");
      toast({
        title: nextStatus === "published" ? "Article published" : "Article unpublished to draft",
        variant: "success",
      });
      await loadArticles();
    } catch (err) {
      toast({
        title: "Status update failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const handleDuplicate = async (postId: string) => {
    try {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duplicateFromPostId: postId }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error ?? "Duplicate failed");
      toast({ title: "Article duplicated as draft", variant: "success" });
      router.push(`/admin/articles/${data.id}`);
    } catch (err) {
      toast({
        title: "Duplicate failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/articles/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Delete failed");
      }
      toast({ title: "Article deleted", variant: "success" });
      setDeleteTarget(null);
      await loadArticles();
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Content
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Articles</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Write, edit, schedule, publish, unpublish, and manage magazine stories.
          </p>
        </div>

        {canCreate && (
          <Button asChild variant="accent">
            <Link href="/admin/articles/new">
              <FilePlus2 className="h-4 w-4" />
              <span>Create New Article</span>
            </Link>
          </Button>
        )}
      </header>

      {/* Filters */}
      <div className="grid gap-3 border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title, excerpt, or slug..."
            className="ps-9"
          />
        </div>
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="archived">Archived</option>
        </Select>
        <Select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by author"
          value={authorId}
          onChange={(e) => setAuthorId(e.target.value)}
        >
          <option value="all">All Authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-6">
          <span className="text-xs text-muted-foreground">From:</span>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-auto"
          />
          <span className="text-xs text-muted-foreground">To:</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-auto"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-border bg-card">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Loading articles...</div>
        ) : loadError ? (
          <div className="p-10 text-center text-sm text-destructive">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void loadArticles()}>
              Retry
            </Button>
          </div>
        ) : articles.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No articles match your current filters.
          </div>
        ) : (
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Article</th>
                <th className="px-4 py-3 text-start font-medium">Status</th>
                <th className="px-4 py-3 text-start font-medium">Category</th>
                <th className="px-4 py-3 text-start font-medium">Author</th>
                <th className="px-4 py-3 text-end font-medium">Views</th>
                <th className="px-4 py-3 text-end font-medium">Updated</th>
                <th className="px-4 py-3 text-end font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {articles.map((article) => (
                <tr key={article.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/admin/articles/${article.id}`}
                      className="font-medium text-foreground hover:text-accent"
                    >
                      {article.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="font-mono">/{article.slug}</span>
                      {article.isFeatured && (
                        <span className="border border-accent/40 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                          Featured
                        </span>
                      )}
                      {article.isEditorsPick && (
                        <span className="border border-border px-1.5 py-0.5 text-[10px]">
                          Editor&apos;s Pick
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={article.status} />
                    {article.status === "scheduled" && article.scheduledFor && (
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {new Date(article.scheduledFor).toLocaleString()}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {article.categoryName ?? "—"}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {article.authorName ?? "—"}
                  </td>
                  <td className="px-4 py-3.5 text-end font-mono text-xs tabular-nums">
                    {article.viewCount}
                  </td>
                  <td className="px-4 py-3.5 text-end font-mono text-xs text-muted-foreground">
                    {new Date(article.updatedAt).toISOString().slice(0, 10)}
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <div className="inline-flex items-center gap-2">
                      {article.status === "published" && (
                        <Link
                          href={`/articles/${article.slug}`}
                          target="_blank"
                          title="View live article"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      {canPublish && article.status !== "published" && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(article, "published")}
                          title="Publish article"
                          className="text-muted-foreground hover:text-emerald-600 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canPublish && article.status === "published" && (
                        <button
                          type="button"
                          onClick={() => handleQuickStatus(article, "draft")}
                          title="Unpublish to draft"
                          className="text-muted-foreground hover:text-amber-600 cursor-pointer"
                        >
                          <Undo2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <Link
                        href={`/admin/articles/${article.id}`}
                        title="Edit article"
                        className="text-muted-foreground hover:text-accent"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      {canCreate && (
                        <button
                          type="button"
                          onClick={() => handleDuplicate(article.id)}
                          title="Duplicate article"
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(article)}
                          title="Delete article"
                          className="text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Article"
        message={`Permanently delete "${deleteTarget?.title ?? ""}" and all of its revisions and comments?`}
        confirmLabel="Delete Article"
      />
    </div>
  );
}
