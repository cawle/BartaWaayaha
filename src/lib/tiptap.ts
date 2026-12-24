export interface TiptapJsonNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: TiptapJsonNode[];
}

export const EMPTY_TIPTAP_DOC: TiptapJsonNode = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function extractPlainTextFromTiptap(node: TiptapJsonNode | null | undefined): string {
  if (!node) return "";
  let out = "";
  if (typeof node.text === "string") {
    out += `${node.text} `;
  }
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      out += extractPlainTextFromTiptap(child);
    }
  }
  return out;
}

export function computeContentStats(contentJson: string): {
  wordCount: number;
  readingTimeMinutes: number;
} {
  try {
    const parsed = JSON.parse(contentJson) as TiptapJsonNode;
    const text = extractPlainTextFromTiptap(parsed).trim();
    if (!text) return { wordCount: 0, readingTimeMinutes: 1 };
    const words = text.split(/\s+/).filter(Boolean).length;
    const readingTimeMinutes = Math.max(1, Math.ceil(words / 200));
    return { wordCount: words, readingTimeMinutes };
  } catch {
    return { wordCount: 0, readingTimeMinutes: 1 };
  }
}

export function slugifyText(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s-]+/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || `item-${Date.now().toString(36)}`;
}

/**
 * Decode a dynamic route or query slug (handling percent-encoded UTF-8 segments)
 * and collect equivalent Unicode normalization candidates for exact database lookup.
 */
export function resolveSlugCandidates(rawSlug: string): string[] {
  const trimmed = rawSlug.trim();
  if (!trimmed) return [];

  const candidates = new Set<string>();
  const addVariants = (value: string) => {
    candidates.add(value);
    candidates.add(value.normalize("NFC"));
    candidates.add(value.normalize("NFKC"));
    candidates.add(value.normalize("NFKD"));
  };

  addVariants(trimmed);

  let current = trimmed;
  for (let i = 0; i < 2; i += 1) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
      addVariants(current);
    } catch {
      break;
    }
  }

  return Array.from(candidates);
}
