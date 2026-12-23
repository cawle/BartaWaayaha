"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Film, Search, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { MediaAssetItem } from "@/components/admin/media-picker-modal";

const FOLDERS = ["general", "articles", "categories", "branding"] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function readImageDimensions(file: File): Promise<{ width?: number; height?: number }> {
  if (!file.type.startsWith("image/")) return {};
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      resolve({});
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  });
}

export function MediaLibraryManager({
  canUpload,
  canEdit,
  canDelete,
}: {
  canUpload: boolean;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const { toast } = useToast();
  const [items, setItems] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [uploadFolder, setUploadFolder] = useState("general");
  const [dragging, setDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  const [selected, setSelected] = useState<MediaAssetItem | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editFolder, setEditFolder] = useState("general");
  const [savingMeta, setSavingMeta] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MediaAssetItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (folderFilter !== "all") params.set("folder", folderFilter);
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/media?${params.toString()}`);
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Failed to load media (${res.status})`);
      }
      const data = (await res.json()) as { items: MediaAssetItem[] };
      setItems(data.items ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load media library";
      setLoadError(msg);
      toast({ title: "Failed to load media library", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [folderFilter, typeFilter, query, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMedia();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMedia]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !canUpload) return;
    const files = Array.from(fileList);

    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        if (!file) continue;
        setUploadProgress(`Uploading ${i + 1} of ${files.length}: ${file.name}`);
        const dims = await readImageDimensions(file);
        const fd = new FormData();
        fd.append("files", file);
        fd.append("folder", uploadFolder);
        if (dims.width) fd.append("width", String(dims.width));
        if (dims.height) fd.append("height", String(dims.height));

        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? `Failed uploading ${file.name}`);
        }
      }
      toast({
        title: `Uploaded ${files.length} file(s) to R2`,
        variant: "success",
      });
      await loadMedia();
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setUploadProgress(null);
    }
  };

  const openDetails = (item: MediaAssetItem) => {
    setSelected(item);
    setEditAlt(item.altText);
    setEditCaption(item.caption);
    setEditFolder(item.folder);
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingMeta(true);
    try {
      const res = await fetch(`/api/admin/media/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          altText: editAlt,
          caption: editCaption,
          folder: editFolder,
        }),
      });
      const data = (await res.json()) as { item?: MediaAssetItem; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      toast({ title: "Media metadata updated", variant: "success" });
      setSelected(null);
      await loadMedia();
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/media/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Delete failed");
      }
      toast({ title: "Media deleted from Cloudflare R2", variant: "success" });
      setDeleteTarget(null);
      setSelected(null);
      await loadMedia();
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

  const copyUrl = async (item: MediaAssetItem) => {
    const fullUrl = `${window.location.origin}${item.url}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedId(item.id);
    toast({ title: "Copied media URL", variant: "info" });
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Cloudflare R2 Storage
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Media Library</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload, organize, inspect, and manage editorial images and videos.
          </p>
        </div>

        {canUpload && (
          <div className="flex items-center gap-2">
            <Select
              aria-label="Target upload folder"
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className="w-36"
            >
              {FOLDERS.map((f) => (
                <option key={f} value={f}>
                  Folder: {f}
                </option>
              ))}
            </Select>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-accent px-4 text-xs font-medium text-accent-foreground hover:bg-accent/90">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Files</span>
              <input
                type="file"
                multiple
                accept="image/*,video/mp4,video/webm"
                className="hidden"
                onChange={(e) => handleUploadFiles(e.target.files)}
              />
            </label>
          </div>
        )}
      </header>

      {/* Drag and drop zone */}
      {canUpload && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleUploadFiles(e.dataTransfer.files);
          }}
          className={cn(
            "border border-dashed px-6 py-6 text-center transition-colors",
            dragging ? "border-accent bg-accent/5" : "border-border bg-card"
          )}
        >
          <p className="text-sm font-medium">
            {uploadProgress ?? "Drag and drop images or videos here to upload to Cloudflare R2"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Supported: JPEG, PNG, WebP, GIF, AVIF (max 10 MB) · MP4, WebM (max 50 MB)
          </p>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search filename, alt text, or caption..."
            className="ps-9"
          />
        </div>
        <Select
          aria-label="Filter by folder"
          value={folderFilter}
          onChange={(e) => setFolderFilter(e.target.value)}
          className="w-40"
        >
          <option value="all">All Folders</option>
          {FOLDERS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by media type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-36"
        >
          <option value="all">All Types</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
        </Select>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading assets...</div>
      ) : loadError ? (
        <div className="border border-destructive/40 bg-destructive/10 p-10 text-center text-sm text-destructive">
          <p>{loadError}</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void loadMedia()}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No media assets match your current filters.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => {
            const isVideo = item.mimeType.startsWith("video/");
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden border border-border bg-card"
              >
                <button
                  type="button"
                  onClick={() => openDetails(item)}
                  className="aspect-[4/3] w-full overflow-hidden bg-muted cursor-pointer"
                >
                  {isVideo ? (
                    <div className="flex h-full w-full items-center justify-center bg-secondary text-muted-foreground">
                      <Film className="h-8 w-8" />
                    </div>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.url}
                      alt={item.altText || item.originalFilename}
                      className="h-full w-full object-cover transition-transform duration-200 hover:scale-[1.02]"
                    />
                  )}
                </button>
                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <p className="truncate text-xs font-medium">{item.originalFilename}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {formatBytes(item.sizeBytes)}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ""} ·{" "}
                      {item.folder}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
                    <button
                      type="button"
                      onClick={() => copyUrl(item)}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>Copy URL</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDetails(item)}
                        className="text-[11px] font-medium text-accent hover:underline cursor-pointer"
                      >
                        Details
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.originalFilename}`}
                          className="text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details & Edit Modal */}
      <ModalDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.originalFilename ?? "Media Details"}
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <div className="aspect-[4/3] overflow-hidden border border-border bg-muted">
                {selected.mimeType.startsWith("video/") ? (
                  <video src={selected.url} controls className="h-full w-full object-contain" />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selected.url}
                    alt={selected.altText || selected.originalFilename}
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div className="space-y-1 font-mono text-[11px] text-muted-foreground">
                <p>Type: {selected.mimeType}</p>
                <p>Size: {formatBytes(selected.sizeBytes)}</p>
                {selected.width && selected.height && (
                  <p>
                    Dimensions: {selected.width} × {selected.height}
                  </p>
                )}
                <p className="break-all">Path: {selected.url}</p>
              </div>
            </div>

            <form onSubmit={handleSaveMetadata} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Folder</label>
                <Select
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  disabled={!canEdit}
                >
                  {FOLDERS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Alternative Text (Alt)</label>
                <Input
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Describe the image for accessibility and SEO"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Caption / Description</label>
                <Textarea
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Editorial caption or credit"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                {canDelete ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteTarget(selected)}
                  >
                    Delete Asset
                  </Button>
                ) : (
                  <span />
                )}
                {canEdit && (
                  <Button type="submit" disabled={savingMeta} size="sm">
                    {savingMeta ? "Saving..." : "Save Metadata"}
                  </Button>
                )}
              </div>
            </form>
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Media Asset"
        message={`Permanently delete "${deleteTarget?.originalFilename ?? ""}" from Cloudflare R2? Any articles referencing this URL will lose the image.`}
        confirmLabel="Delete Permanently"
      />
    </div>
  );
}
