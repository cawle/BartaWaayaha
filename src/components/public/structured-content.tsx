import React from "react";
import Link from "next/link";

interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  text?: string;
  marks?: TiptapMark[];
  content?: TiptapNode[];
}

function sanitizeHref(raw: unknown): string {
  const href = typeof raw === "string" ? raw.trim() : "#";
  if (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("/")) {
    return href;
  }
  return "#";
}

function extractYoutubeEmbedSrc(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw);
    if (u.hostname.includes("youtube.com") || u.hostname.includes("youtube-nocookie.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
      if (u.pathname.startsWith("/embed/")) return `https://www.youtube-nocookie.com${u.pathname}`;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace("/", "");
      if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

function renderMarks(text: string, marks?: TiptapMark[]): React.ReactNode {
  if (!marks || marks.length === 0) return text;
  return marks.reduce<React.ReactNode>((acc, mark, idx) => {
    switch (mark.type) {
      case "bold":
        return <strong key={idx}>{acc}</strong>;
      case "italic":
        return <em key={idx}>{acc}</em>;
      case "underline":
        return <u key={idx}>{acc}</u>;
      case "strike":
        return <s key={idx}>{acc}</s>;
      case "code":
        return (
          <code key={idx} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.9em]">
            {acc}
          </code>
        );
      case "highlight": {
        const color = typeof mark.attrs?.color === "string" ? mark.attrs.color : "#fde68a";
        return (
          <mark key={idx} style={{ backgroundColor: color }} className="px-0.5 text-foreground">
            {acc}
          </mark>
        );
      }
      case "textStyle": {
        const style: React.CSSProperties = {};
        if (typeof mark.attrs?.color === "string") style.color = mark.attrs.color;
        if (typeof mark.attrs?.backgroundColor === "string")
          style.backgroundColor = mark.attrs.backgroundColor;
        if (typeof mark.attrs?.fontFamily === "string") style.fontFamily = mark.attrs.fontFamily;
        if (typeof mark.attrs?.fontSize === "string") style.fontSize = mark.attrs.fontSize;
        if (typeof mark.attrs?.lineHeight === "string") style.lineHeight = mark.attrs.lineHeight;
        return (
          <span key={idx} style={style}>
            {acc}
          </span>
        );
      }
      case "link": {
        const safeHref = sanitizeHref(mark.attrs?.href);
        return (
          <a
            key={idx}
            href={safeHref}
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-4 hover:opacity-80"
          >
            {acc}
          </a>
        );
      }
      default:
        return acc;
    }
  }, text);
}

function alignClass(align: unknown): string {
  switch (align) {
    case "center":
      return "text-center";
    case "right":
      return "text-right";
    case "justify":
      return "text-justify";
    case "left":
      return "text-left";
    default:
      return "";
  }
}

function renderNode(node: TiptapNode, key: number): React.ReactNode {
  const children = node.content?.map((child, i) => renderNode(child, i));

  switch (node.type) {
    case "doc":
      return <>{children}</>;
    case "text":
      return <React.Fragment key={key}>{renderMarks(node.text ?? "", node.marks)}</React.Fragment>;
    case "hardBreak":
      return <br key={key} />;
    case "paragraph":
      return (
        <p key={key} className={`mb-5 text-base leading-[1.85] text-foreground/90 ${alignClass(node.attrs?.textAlign)}`}>
          {children}
        </p>
      );
    case "heading": {
      const level = Number(node.attrs?.level ?? 2);
      const cls = alignClass(node.attrs?.textAlign);
      if (level === 1)
        return (
          <h1 key={key} className={`mt-10 mb-4 font-serif text-3xl font-semibold tracking-tight ${cls}`}>
            {children}
          </h1>
        );
      if (level === 2)
        return (
          <h2 key={key} className={`mt-9 mb-3 font-serif text-2xl font-semibold tracking-tight ${cls}`}>
            {children}
          </h2>
        );
      if (level === 3)
        return (
          <h3 key={key} className={`mt-7 mb-2.5 font-serif text-xl font-semibold ${cls}`}>
            {children}
          </h3>
        );
      return (
        <h4 key={key} className={`mt-6 mb-2 font-serif text-lg font-semibold ${cls}`}>
          {children}
        </h4>
      );
    }
    case "bulletList":
      return (
        <ul key={key} className="mb-6 list-disc space-y-2 ps-6 text-foreground/90">
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className="mb-6 list-decimal space-y-2 ps-6 text-foreground/90">
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="my-7 border-s-2 border-accent ps-5 font-serif text-lg italic text-muted-foreground"
        >
          {children}
        </blockquote>
      );
    case "codeBlock":
      return (
        <pre
          key={key}
          className="my-6 overflow-x-auto border border-border bg-secondary p-4 font-mono text-xs"
        >
          <code>{children}</code>
        </pre>
      );
    case "horizontalRule":
      return <hr key={key} className="my-8 border-border" />;
    case "calloutBlock": {
      const tone = String(node.attrs?.tone ?? "note");
      const toneClass =
        tone === "warning"
          ? "border-amber-600/60 bg-amber-50/40 dark:bg-amber-950/20"
          : "border-accent bg-accent/5";
      return (
        <div key={key} className={`my-6 border-s-2 px-5 py-4 ${toneClass}`}>
          {children}
        </div>
      );
    }
    case "buttonBlock": {
      const label = String(node.attrs?.label ?? "Read More");
      const href = sanitizeHref(node.attrs?.href);
      const variant = String(node.attrs?.variant ?? "accent");
      return (
        <div key={key} className="my-6">
          <Link
            href={href}
            className={
              variant === "primary"
                ? "inline-block rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
                : "inline-block rounded-sm bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground"
            }
          >
            {label}
          </Link>
        </div>
      );
    }
    case "editorialImage":
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
      if (!src) return null;
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      const caption = typeof node.attrs?.caption === "string" ? node.attrs.caption : "";
      const align = String(node.attrs?.align ?? "center");
      const width = String(node.attrs?.width ?? "100%");
      const marginCls =
        align === "left" ? "me-auto" : align === "right" ? "ms-auto" : "mx-auto";

      return (
        <figure key={key} className={`my-7 ${marginCls}`} style={{ width, maxWidth: "100%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-auto w-full border border-border object-cover" />
          {caption && (
            <figcaption className="mt-2 text-center text-xs text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }
    case "imageGallery": {
      const images = Array.isArray(node.attrs?.images)
        ? (node.attrs.images as Array<{ src: string; alt?: string; caption?: string }>)
        : [];
      const cols = Number(node.attrs?.columns ?? 2) === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";
      return (
        <div key={key} className={`my-7 grid gap-4 ${cols}`}>
          {images.map((img, i) => (
            <figure key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.src}
                alt={img.alt ?? ""}
                className="aspect-[4/3] w-full border border-border object-cover"
              />
              {img.caption && (
                <figcaption className="mt-1.5 text-xs text-muted-foreground">
                  {img.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      );
    }
    case "youtube": {
      const embedSrc = extractYoutubeEmbedSrc(node.attrs?.src);
      if (!embedSrc) return null;
      return (
        <div key={key} className="my-7 aspect-video w-full overflow-hidden border border-border bg-black">
          <iframe
            src={embedSrc}
            title="Embedded video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      );
    }
    case "table":
      return (
        <div key={key} className="my-7 overflow-x-auto border border-border">
          <table className="w-full border-collapse text-start text-sm">
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case "tableRow":
      return (
        <tr key={key} className="border-b border-border last:border-b-0">
          {children}
        </tr>
      );
    case "tableHeader":
      return (
        <th key={key} className="border-e border-border bg-secondary/60 px-3 py-2 text-start font-semibold last:border-e-0">
          {children}
        </th>
      );
    case "tableCell":
      return (
        <td key={key} className="border-e border-border px-3 py-2 align-top last:border-e-0">
          {children}
        </td>
      );
    default:
      return <div key={key}>{children}</div>;
  }
}

export function StructuredArticleContent({ contentJson }: { contentJson: string }) {
  let parsed: TiptapNode | null = null;
  try {
    parsed = JSON.parse(contentJson) as TiptapNode;
  } catch {
    parsed = null;
  }

  if (!parsed || parsed.type !== "doc") {
    return null;
  }

  return <div className="max-w-2xl">{renderNode(parsed, 0)}</div>;
}
