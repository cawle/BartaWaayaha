"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Eye,
  History,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import { EMPTY_TIPTAP_DOC, slugifyText } from "@/lib/tiptap";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { TiptapEditor } from "@/components/admin/tiptap-editor";
import { MediaPickerModal, type MediaAssetItem } from "@/components/admin/media-picker-modal";
import { StructuredArticleContent } from "@/components/public/structured-content";

type ArticleStatus = "draft" | "scheduled" | "published" | "archived";

interface RevisionItem {
  id: string;
  versionNumber: number;
  title: string;
  snapshotJson: string;
  changeSummary: string | null;
  createdAt: string;
}

interface EditorOptions {
  categories: Array<{ id: string; name: string }>;
  tags: Array<{ id: string; name: string }>;
  authors: Array<{ id: string; name: string }>;
}

interface InitialArticleData {
  id?: string;
  authorId: string | null;
  primaryCategoryId: string | null;
  featuredMediaId: string | null;
  featuredImageUrl: string | null;
  title: string;
  slug: string;
  excerpt: string;
  contentJson: string;
  status: ArticleStatus;
  scheduledFor: string | null;
  isFeatured: boolean;
  isEditorsPick: boolean;
  allowComments: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  tagIds: string[];
  revisions: RevisionItem[];
}

export function ArticleEditorWorkspace({
  initialData,
  options,
  canPublish,
  canDelete,
  canEditAnyAuthor,
}: {
  initialData: InitialArticleData;
  options: EditorOptions;
  canPublish: boolean;
  canDelete: boolean;
  canEditAnyAuthor: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [postId, setPostId] = useState<string | undefined>(initialData.id);
  const [title, setTitle] = useState(initialData.title);
  const [slug, setSlug] = useState(initialData.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initialData.id));
  const [excerpt, setExcerpt] = useState(initialData.excerpt);
  const [contentJson, setContentJson] = useState(
    initialData.contentJson || JSON.stringify(EMPTY_TIPTAP_DOC)
  );
  const [status, setStatus] = useState<ArticleStatus>(initialData.status);
  const [scheduledFor, setScheduledFor] = useState(
    initialData.scheduledFor ? initialData.scheduledFor.slice(0, 16) : ""
  );

  const [primaryCategoryId, setPrimaryCategoryId] = useState(
    initialData.primaryCategoryId ?? ""
  );
  const [authorId, setAuthorId] = useState(initialData.authorId ?? "");
  const [featuredMediaId, setFeaturedMediaId] = useState(initialData.featuredMediaId ?? "");
  const [featuredImageUrl, setFeaturedImageUrl] = useState(initialData.featuredImageUrl ?? "");
  const [isFeatured, setIsFeatured] = useState(initialData.isFeatured);
  const [isEditorsPick, setIsEditorsPick] = useState(initialData.isEditorsPick);
  const [allowComments, setAllowComments] = useState(initialData.allowComments);

  const [availableTags, setAvailableTags] = useState(options.tags);
  const [tagIds, setTagIds] = useState<string[]>(initialData.tagIds);
  const [newTagName, setNewTagName] = useState("");
  const [creatingTag, setCreatingTag] = useState(false);

  const [seoTitle, setSeoTitle] = useState(initialData.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initialData.seoDescription ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(initialData.canonicalUrl ?? "");

  const [revisions, setRevisions] = useState<RevisionItem[]>(initialData.revisions);
  const [saving, setSaving] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<string>(
    initialData.id ? "All changes saved" : "Draft not saved yet"
  );
  const [dirty, setDirty] = useState(false);

  const [featuredPickerOpen, setFeaturedPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const markDirty = () => {
    setDirty(true);
    setAutosaveStatus("Unsaved changes");
  };

  const persistArticle = useCallback(
    async (opts?: {
      statusOverride?: ArticleStatus;
      silent?: boolean;
      createRevision?: boolean;
    }) => {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) {
        if (!opts?.silent) {
          toast({ title: "Please enter an article title first", variant: "error" });
        }
        return;
      }

      const nextStatus = opts?.statusOverride ?? status;
      if (nextStatus === "scheduled" && !scheduledFor) {
        if (!opts?.silent) {
          toast({ title: "Please choose a scheduled publish date and time", variant: "error" });
        }
        return;
      }

      const slugToUse = slug.trim() || slugifyText(trimmedTitle);
      setSaving(true);
      setAutosaveStatus("Saving...");

      const payload = {
        primaryCategoryId: primaryCategoryId || null,
        featuredMediaId: featuredMediaId || null,
        authorId: authorId || null,
        title: trimmedTitle,
        slug: slugToUse,
        excerpt,
        contentJson,
        status: nextStatus,
        scheduledFor: nextStatus === "scheduled" && scheduledFor ? scheduledFor : null,
        isFeatured,
        isEditorsPick,
        allowComments,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        canonicalUrl: canonicalUrl.trim() || null,
        tagIds,
        createRevision: opts?.createRevision ?? true,
      };

      try {
        if (!postId) {
          const res = await fetch("/api/admin/articles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = (await res.json()) as { id?: string; slug?: string; error?: string };
          if (!res.ok || !data.id) throw new Error(data.error ?? "Save failed");

          setPostId(data.id);
          if (data.slug) setSlug(data.slug);
          setStatus(nextStatus);
          setDirty(false);
          setAutosaveStatus(`Saved at ${new Date().toLocaleTimeString()}`);
          if (!opts?.silent) {
            toast({
              title:
                nextStatus === "published"
                  ? "Article published"
                  : nextStatus === "scheduled"
                    ? "Article scheduled"
                    : "Article saved as draft",
              variant: "success",
            });
          }
          router.replace(`/admin/articles/${data.id}`);
          return;
        }

        const res = await fetch(`/api/admin/articles/${postId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          slug?: string;
          status?: ArticleStatus;
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? "Save failed");

        if (data.slug) setSlug(data.slug);
        setStatus(data.status ?? nextStatus);
        setDirty(false);
        setAutosaveStatus(`Saved at ${new Date().toLocaleTimeString()}`);

        if (!opts?.silent) {
          toast({
            title:
              nextStatus === "published"
                ? "Article published"
                : nextStatus === "scheduled"
                  ? "Article scheduled"
                  : nextStatus === "draft" && status === "published"
                    ? "Article unpublished"
                    : "Article saved",
            variant: "success",
          });
        }

        if (opts?.createRevision !== false) {
          const detailRes = await fetch(`/api/admin/articles/${postId}`);
          if (detailRes.ok) {
            const detailData = (await detailRes.json()) as {
              article?: { revisions?: RevisionItem[] };
            };
            if (detailData.article?.revisions) {
              setRevisions(detailData.article.revisions);
            }
          }
        }
      } catch (err) {
        setAutosaveStatus("Save failed");
        if (!opts?.silent) {
          toast({
            title: "Could not save article",
            description: err instanceof Error ? err.message : undefined,
            variant: "error",
          });
        }
      } finally {
        setSaving(false);
      }
    },
    [
      allowComments,
      authorId,
      canonicalUrl,
      contentJson,
      excerpt,
      featuredMediaId,
      isEditorsPick,
      isFeatured,
      postId,
      primaryCategoryId,
      router,
      scheduledFor,
      seoDescription,
      seoTitle,
      slug,
      status,
      tagIds,
      title,
      toast,
    ]
  );

  // Debounced autosave every 4s for existing articles
  const persistRef = useRef(persistArticle);
  useEffect(() => {
    persistRef.current = persistArticle;
  }, [persistArticle]);

  useEffect(() => {
    if (!dirty || !postId || !title.trim()) return;
    const timer = setTimeout(() => {
      void persistRef.current({ silent: true, createRevision: false });
    }, 4000);
    return () => clearTimeout(timer);
  }, [dirty, postId, title, contentJson, excerpt]);

  const toggleTag = (id: string) => {
    markDirty();
    setTagIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreateQuickTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) return;
    setCreatingTag(true);
    try {
      const res = await fetch("/api/admin/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await res.json()) as { id?: string; name?: string; error?: string };
      if (!res.ok || !data.id) throw new Error(data.error ?? "Failed to create tag");
      setAvailableTags((prev) => [...prev, { id: data.id!, name: data.name ?? trimmed }]);
      setTagIds((prev) => [...prev, data.id!]);
      setNewTagName("");
      markDirty();
      toast({ title: `Tag "${trimmed}" added`, variant: "success" });
    } catch (err) {
      toast({
        title: "Could not create tag",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setCreatingTag(false);
    }
  };

  const handleDelete = async () => {
    if (!postId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/articles/${postId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Delete failed");
      }
      toast({ title: "Article deleted", variant: "success" });
      router.push("/admin/articles");
      router.refresh();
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

  const categoryName =
    options.categories.find((c) => c.id === primaryCategoryId)?.name ?? "Editorial";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/articles">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Articles</span>
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <p className="font-serif text-xl font-semibold">
                {postId ? "Edit Article" : "New Article"}
              </p>
              <span className="border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] uppercase">
                {status}
              </span>
            </div>
            <p className="font-mono text-[11px] text-muted-foreground">{autosaveStatus}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {postId && status === "published" && slug && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/articles/${slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Live</span>
              </Link>
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-3.5 w-3.5" />
            <span>Preview</span>
          </Button>
          {postId && (
            <Button type="button" variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
              <History className="h-3.5 w-3.5" />
              <span>Revisions ({revisions.length})</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => persistArticle({ statusOverride: "draft", createRevision: true })}
          >
            {status === "published" ? (
              <>
                <Undo2 className="h-3.5 w-3.5" />
                <span>Unpublish</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>Save Draft</span>
              </>
            )}
          </Button>
          {canPublish && status === "scheduled" && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={saving}
              onClick={() => persistArticle({ statusOverride: "scheduled", createRevision: true })}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Schedule</span>
            </Button>
          )}
          {canPublish && (
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={saving}
              onClick={() => persistArticle({ statusOverride: "published", createRevision: true })}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{status === "published" ? "Update Published" : "Publish"}</span>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Writing Column */}
        <div className="space-y-4 lg:col-span-8">
          <div className="space-y-1.5">
            <label htmlFor="article-title" className="text-xs font-medium text-muted-foreground">
              Article Title
            </label>
            <Input
              id="article-title"
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (!slugTouched) {
                  setSlug(slugifyText(nextTitle));
                }
                markDirty();
              }}
              placeholder="Enter article headline..."
              className="h-11 font-serif text-xl"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="article-slug" className="text-xs font-medium text-muted-foreground">
                URL Slug
              </label>
              <Input
                id="article-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                  markDirty();
                }}
                placeholder="article-url-slug"
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="article-excerpt" className="text-xs font-medium text-muted-foreground">
                Excerpt / Summary
              </label>
              <Input
                id="article-excerpt"
                value={excerpt}
                onChange={(e) => {
                  setExcerpt(e.target.value);
                  markDirty();
                }}
                placeholder="Brief editorial summary..."
              />
            </div>
          </div>

          <TiptapEditor
            valueJson={contentJson}
            onChangeJson={(next) => {
              setContentJson(next);
              markDirty();
            }}
          />
        </div>

        {/* Metadata & Publishing Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Publishing Status */}
          <section className="space-y-3 border border-border bg-card p-4">
            <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Publishing
            </h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Status</label>
              <Select
                value={status}
                disabled={!canPublish}
                onChange={(e) => {
                  setStatus(e.target.value as ArticleStatus);
                  markDirty();
                }}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </Select>
            </div>

            {status === "scheduled" && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Schedule Date &amp; Time</label>
                <Input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => {
                    setScheduledFor(e.target.value);
                    markDirty();
                  }}
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium">Featured Story</span>
              <Switch
                checked={isFeatured}
                onCheckedChange={(v) => {
                  setIsFeatured(v);
                  markDirty();
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Editor&apos;s Pick</span>
              <Switch
                checked={isEditorsPick}
                onCheckedChange={(v) => {
                  setIsEditorsPick(v);
                  markDirty();
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Allow Reader Comments</span>
              <Switch
                checked={allowComments}
                onCheckedChange={(v) => {
                  setAllowComments(v);
                  markDirty();
                }}
              />
            </div>
          </section>

          {/* Featured Image */}
          <section className="space-y-3 border border-border bg-card p-4">
            <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Featured Image
            </h2>
            {featuredImageUrl ? (
              <div className="space-y-2">
                <div className="aspect-[16/10] overflow-hidden border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featuredImageUrl}
                    alt="Featured"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setFeaturedPickerOpen(true)}
                  >
                    Replace
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setFeaturedMediaId("");
                      setFeaturedImageUrl("");
                      markDirty();
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setFeaturedPickerOpen(true)}
              >
                <ImagePlus className="h-4 w-4" />
                <span>Upload or Choose Image</span>
              </Button>
            )}
          </section>

          {/* Category, Tags, Author */}
          <section className="space-y-3 border border-border bg-card p-4">
            <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Category &amp; Tags
            </h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Category</label>
              <Select
                value={primaryCategoryId}
                onChange={(e) => {
                  setPrimaryCategoryId(e.target.value);
                  markDirty();
                }}
              >
                <option value="">Uncategorized</option>
                {options.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            {canEditAnyAuthor && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Author</label>
                <Select
                  value={authorId}
                  onChange={(e) => {
                    setAuthorId(e.target.value);
                    markDirty();
                  }}
                >
                  {options.authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-medium">Tags</label>
              {availableTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map((tag) => {
                    const selected = tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTag(tag.id)}
                        className={cn(
                          "border px-2 py-1 text-xs transition-colors cursor-pointer",
                          selected
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex gap-1.5 pt-1">
                <Input
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="New tag name..."
                  className="h-8 text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleCreateQuickTag();
                    }
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={creatingTag || !newTagName.trim()}
                  onClick={handleCreateQuickTag}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </section>

          {/* SEO */}
          <section className="space-y-3 border border-border bg-card p-4">
            <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              SEO Metadata
            </h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">SEO Title</label>
              <Input
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.target.value);
                  markDirty();
                }}
                placeholder={title || "Optional SEO title"}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Meta Description</label>
              <Textarea
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  markDirty();
                }}
                placeholder="Search engine snippet description..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Canonical URL (optional)</label>
              <Input
                value={canonicalUrl}
                onChange={(e) => {
                  setCanonicalUrl(e.target.value);
                  markDirty();
                }}
                placeholder="https://..."
              />
            </div>
          </section>

          {/* Danger Zone */}
          {postId && canDelete && (
            <section className="border border-destructive/30 bg-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-destructive">Delete Article</p>
                  <p className="text-[11px] text-muted-foreground">
                    Permanently remove this article.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </Button>
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Featured Image Picker */}
      <MediaPickerModal
        open={featuredPickerOpen}
        onClose={() => setFeaturedPickerOpen(false)}
        onSelect={(asset: MediaAssetItem) => {
          setFeaturedMediaId(asset.id);
          setFeaturedImageUrl(asset.url);
          markDirty();
        }}
        folder="articles"
      />

      {/* Preview Modal */}
      <ModalDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Article Preview"
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {categoryName}
          </p>
          <h1 className="font-serif text-3xl font-semibold">
            {title || "Untitled Article"}
          </h1>
          {excerpt && <p className="text-base text-muted-foreground">{excerpt}</p>}
          {featuredImageUrl && (
            <div className="aspect-[16/10] overflow-hidden border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={featuredImageUrl} alt="" className="h-full w-full object-cover" />
            </div>
          )}
          <StructuredArticleContent contentJson={contentJson} />
        </div>
      </ModalDialog>

      {/* Revision History Modal */}
      <ModalDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Revision History"
        maxWidthClass="max-w-xl"
      >
        {revisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No saved revisions yet.</p>
        ) : (
          <div className="divide-y divide-border border border-border">
            {revisions.map((rev) => (
              <div key={rev.id} className="flex items-center justify-between gap-4 p-3 text-xs">
                <div>
                  <p className="font-medium">
                    v{rev.versionNumber} — {rev.title}
                  </p>
                  <p className="text-muted-foreground">
                    {rev.changeSummary ?? "Snapshot"} ·{" "}
                    {new Date(rev.createdAt).toLocaleString()}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTitle(rev.title);
                    setContentJson(rev.snapshotJson);
                    markDirty();
                    setHistoryOpen(false);
                    toast({
                      title: `Restored revision v${rev.versionNumber} into editor`,
                      variant: "info",
                    });
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore</span>
                </Button>
              </div>
            ))}
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Article"
        message={`Permanently delete "${title || "this article"}"? This cannot be undone.`}
        confirmLabel="Delete Article"
      />
    </div>
  );
}
