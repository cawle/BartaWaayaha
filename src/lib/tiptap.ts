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
    .replace(/[^\p{L}\p{N}\s-]+/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || `item-${Date.now().toString(36)}`;
}
