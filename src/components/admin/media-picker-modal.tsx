"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ImagePlus, Search, Upload } from "lucide-react";
import { ModalDialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export interface MediaAssetItem {
  id: string;
  url: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  folder: string;
  altText: string;
  caption: string;
}

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAssetItem) => void;
  acceptType?: "all" | "image" | "video";
  folder?: string;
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

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  acceptType = "image",
  folder = "general",
}: MediaPickerModalProps) {
  const { toast } = useToast();
  const [items, setItems] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (acceptType !== "all") params.set("type", acceptType);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/media?${params.toString()}`);
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error ?? `Failed to load media (${res.status})`);
      }
      const data = (await res.json()) as { items: MediaAssetItem[] };
      setItems(data.items ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not load media library";
      setLoadError(msg);
      toast({ title: "Could not load media library", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [acceptType, query, toast]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      void loadMedia();
    }, 0);
    return () => clearTimeout(timer);
  }, [open, loadMedia]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploadedItems: MediaAssetItem[] = [];
      for (const file of Array.from(files)) {
        const dims = await readImageDimensions(file);
        const fd = new FormData();
        fd.append("files", file);
        fd.append("folder", folder);
        if (dims.width) fd.append("width", String(dims.width));
        if (dims.height) fd.append("height", String(dims.height));

        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const data = (await res.json()) as { items?: MediaAssetItem[]; error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? "Upload failed");
        }
        if (data.items) uploadedItems.push(...data.items);
      }

      if (uploadedItems[0]) {
        toast({ title: "Uploaded to Cloudflare R2", variant: "success" });
        await loadMedia();
        onSelect(uploadedItems[0]);
        onClose();
      }
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Select Media Asset"
      description="Choose an asset from Cloudflare R2 or upload a new file."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search filename or alt text..."
              className="ps-9"
            />
          </div>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-secondary px-3 text-xs font-medium hover:bg-secondary/80">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? "Uploading..." : "Upload File"}</span>
            <input
              type="file"
              accept={acceptType === "video" ? "video/mp4,video/webm" : "image/*,video/mp4,video/webm"}
              className="hidden"
              disabled={uploading}
              onChange={(e) => handleUpload(e.target.files)}
            />
          </label>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-muted-foreground">Loading media library...</p>
        ) : loadError ? (
          <div className="border border-destructive/40 bg-destructive/10 py-10 text-center text-sm text-destructive">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void loadMedia()}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="border border-dashed border-border py-12 text-center">
            <ImagePlus className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">No matching media files yet.</p>
          </div>
        ) : (
          <div className="grid max-h-[52vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className={cn(
                  "group flex flex-col overflow-hidden border border-border bg-background text-start transition-colors hover:border-accent cursor-pointer"
                )}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                  {item.mimeType.startsWith("video/") ? (
                    <video src={item.url} className="h-full w-full object-cover" muted />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.url}
                      alt={item.altText || item.originalFilename}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="p-2">
                  <p className="truncate text-xs font-medium">{item.originalFilename}</p>
                  <p className="font-mono text-[10px] text-muted-foreground">{item.folder}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-end border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
