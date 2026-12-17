"use client";

import { useEffect } from "react";

export function ArticleViewTracker({ postId, path }: { postId: string; path: string }) {
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, path }),
      signal: controller.signal,
    }).catch(() => {});

    return () => controller.abort();
  }, [postId, path]);

  return null;
}
