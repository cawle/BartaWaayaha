"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { slugifyText } from "@/lib/tiptap";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface TagRow {
  id: string;
  name: string;
  slug: string;
  articleCount: number;
}

export function TagsManager() {
  const { toast } = useToast();
  const [items, setItems] = useState<TagRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TagRow | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TagRow | null>(null);

  const loadTags = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/tags");
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Failed to load tags (${res.status})`);
      }
      const data = (await res.json()) as { tags: TagRow[] };
      setItems(data.tags ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load tags";
      setLoadError(msg);
      toast({ title: "Failed to load tags", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTags();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTags]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast({ title: "Enter a tag name", variant: "error" });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/tags", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? { id: editing.id, name: trimmedName, slug: slug.trim() || slugifyText(trimmedName) }
            : { name: trimmedName, slug: slug.trim() || slugifyText(trimmedName) }
        ),
      });
      if (!res.ok) throw new Error("Save failed");
      toast({ title: editing ? "Tag updated" : "Tag created", variant: "success" });
      setModalOpen(false);
      await loadTags();
    } catch {
      toast({ title: "Save failed", variant: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/tags?id=${deleteTarget.id}`, { method: "DELETE" });
    toast({ title: "Tag deleted", variant: "success" });
    setDeleteTarget(null);
    await loadTags();
  };

  const filtered = items.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.name.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Editorial Taxonomy
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Tags</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Label articles with topic tags for discovery and related reading.
          </p>
        </div>
        <Button
          type="button"
          variant="accent"
          onClick={() => {
            setEditing(null);
            setName("");
            setSlug("");
            setSlugTouched(false);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New Tag</span>
        </Button>
      </header>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tags..."
          className="ps-9"
        />
      </div>

      <div className="overflow-x-auto border border-border bg-card">
        {loading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
        ) : loadError ? (
          <div className="p-8 text-center text-sm text-destructive">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void loadTags()}>
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No tags found.</div>
        ) : (
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start font-medium">Tag</th>
                <th className="px-4 py-3 text-start font-medium">Slug</th>
                <th className="px-4 py-3 text-end font-medium">Articles</th>
                <th className="px-4 py-3 text-end font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((tag) => (
                <tr key={tag.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3 font-medium">#{tag.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">/{tag.slug}</td>
                  <td className="px-4 py-3 text-end font-mono text-xs">{tag.articleCount}</td>
                  <td className="px-4 py-3 text-end">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(tag);
                          setName(tag.name);
                          setSlug(tag.slug);
                          setSlugTouched(true);
                          setModalOpen(true);
                        }}
                        className="text-muted-foreground hover:text-accent cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tag)}
                        className="text-muted-foreground hover:text-destructive cursor-pointer"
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
        title={editing ? "Edit Tag" : "Create Tag"}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Tag Name</label>
            <Input
              value={name}
              required
              onChange={(e) => {
                const v = e.target.value;
                setName(v);
                if (!slugTouched) setSlug(slugifyText(v));
              }}
              placeholder="e.g. Literature, History, Media"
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
              placeholder="tag-slug"
              className="font-mono text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              {saving ? "Saving..." : "Save Tag"}
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Tag"
        message={`Remove "${deleteTarget?.name ?? ""}" from all associated articles?`}
      />
    </div>
  );
}
