"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ImagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { slugifyText } from "@/lib/tiptap";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { MediaPickerModal, type MediaAssetItem } from "@/components/admin/media-picker-modal";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string | null;
  sortOrder: number;
  imageMediaId: string | null;
  imageUrl: string | null;
  articleCount: number;
}

export function CategoriesManager() {
  const { toast } = useToast();
  const [items, setItems] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#a63a24");
  const [sortOrder, setSortOrder] = useState(0);
  const [imageMediaId, setImageMediaId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/categories");
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Failed to load categories (${res.status})`);
      }
      const data = (await res.json()) as { categories: CategoryRow[] };
      setItems(data.categories ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load categories";
      setLoadError(msg);
      toast({ title: "Failed to load categories", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCategories();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setSlugTouched(false);
    setDescription("");
    setColor("#a63a24");
    setSortOrder(items.length);
    setImageMediaId("");
    setImageUrl("");
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryRow) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setDescription(cat.description);
    setColor(cat.color ?? "#a63a24");
    setSortOrder(cat.sortOrder);
    setImageMediaId(cat.imageMediaId ?? "");
    setImageUrl(cat.imageUrl ?? "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast({ title: "Enter a category name", variant: "error" });
      return;
    }

    setSaving(true);
    try {
      const url = editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          slug: slug.trim() || slugifyText(trimmedName),
          description,
          imageMediaId: imageMediaId || null,
          color: color || null,
          sortOrder,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json()) as { error?: string };
        throw new Error(errData.error ?? "Save failed");
      }
      toast({ title: editing ? "Category updated" : "Category created", variant: "success" });
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast({ title: "Category deleted", variant: "success" });
      setDeleteTarget(null);
      await loadCategories();
    } catch {
      toast({ title: "Could not delete category", variant: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = items.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.name.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Taxonomy
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Categories</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize magazine articles into clear editorial sections.
          </p>
        </div>
        <Button type="button" variant="accent" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>New Category</span>
        </Button>
      </header>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search categories..."
          className="ps-9"
        />
      </div>

      <div className="overflow-x-auto border border-border bg-card">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Loading...</div>
        ) : loadError ? (
          <div className="p-10 text-center text-sm text-destructive">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void loadCategories()}>
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No categories found.</div>
        ) : (
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Category</th>
                <th className="px-4 py-3 text-start font-medium">Slug</th>
                <th className="px-4 py-3 text-start font-medium">Description</th>
                <th className="px-4 py-3 text-end font-medium">Articles</th>
                <th className="px-4 py-3 text-end font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((cat) => (
                <tr key={cat.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {cat.imageUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={cat.imageUrl} alt="" className="h-9 w-12 border object-cover" />
                      )}
                      <div>
                        <p className="font-medium">{cat.name}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          Order: {cat.sortOrder}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                    /{cat.slug}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3.5 text-xs text-muted-foreground">
                    {cat.description || "—"}
                  </td>
                  <td className="px-4 py-3.5 text-end font-mono text-xs tabular-nums">
                    {cat.articleCount}
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="text-muted-foreground hover:text-accent cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Category" : "Create Category"}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Category Name</label>
              <Input
                value={name}
                required
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!slugTouched) setSlug(slugifyText(val));
                }}
                placeholder="Culture, Politics, Essays..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">URL Slug</label>
              <Input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="category-slug"
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional editorial description..."
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Accent Color</label>
              <Input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 p-1"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Sort Order</label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Category Image</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setMediaOpen(true)}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{imageUrl ? "Change" : "Select"}</span>
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              {saving ? "Saving..." : "Save Category"}
            </Button>
          </div>
        </form>
      </ModalDialog>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset: MediaAssetItem) => {
          setImageMediaId(asset.id);
          setImageUrl(asset.url);
        }}
        folder="categories"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name ?? ""}"? Associated articles will remain published without this category.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
