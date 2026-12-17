"use client";

import React, { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Youtube from "@tiptap/extension-youtube";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Highlighter,
  Image as ImageIcon,
  Images,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Quote,
  Redo2,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
  Video,
} from "lucide-react";
import {
  ButtonBlock,
  CalloutBlock,
  EditorialImage,
  ImageGallery,
} from "@/lib/tiptap-extensions";
import { computeContentStats, EMPTY_TIPTAP_DOC } from "@/lib/tiptap";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { MediaPickerModal, type MediaAssetItem } from "@/components/admin/media-picker-modal";
import { useToast } from "@/components/ui/toast";

interface TiptapEditorProps {
  valueJson: string;
  onChangeJson: (nextJson: string) => void;
}

function safeParseDoc(json: string) {
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === "object" && parsed.type === "doc") {
      return parsed;
    }
  } catch {
    // ignore
  }
  return EMPTY_TIPTAP_DOC;
}

function ToolbarBtn({
  active,
  onClick,
  title,
  disabled,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  title: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center rounded-sm text-xs transition-colors cursor-pointer disabled:opacity-40",
        active
          ? "bg-primary text-primary-foreground"
          : "text-foreground/80 hover:bg-secondary hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

export function TiptapEditor({ valueJson, onChangeJson }: TiptapEditorProps) {
  const { toast } = useToast();

  const [mediaPickerMode, setMediaPickerMode] = useState<"single" | "gallery" | null>(null);
  const [galleryBuffer, setGalleryBuffer] = useState<Array<{ src: string; alt: string; caption: string }>>([]);

  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");

  const [videoDialogOpen, setVideoDialogOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");

  const [buttonDialogOpen, setButtonDialogOpen] = useState(false);
  const [btnLabel, setBtnLabel] = useState("Read More");
  const [btnHref, setBtnHref] = useState("/");
  const [btnVariant, setBtnVariant] = useState<"primary" | "accent">("accent");

  const [imageConfigOpen, setImageConfigOpen] = useState(false);
  const [imgAlign, setImgAlign] = useState("center");
  const [imgWidth, setImgWidth] = useState("100%");
  const [imgCaption, setImgCaption] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: { openOnClick: false },
      }),
      TextStyleKit,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableKit.configure({
        table: { resizable: true },
      }),
      Youtube.configure({
        controls: true,
        nocookie: true,
      }),
      Placeholder.configure({
        placeholder: "Begin writing your article...",
      }),
      EditorialImage,
      CalloutBlock,
      ButtonBlock,
      ImageGallery,
    ],
    content: safeParseDoc(valueJson),
    onUpdate: ({ editor: ed }) => {
      onChangeJson(JSON.stringify(ed.getJSON()));
    },
    editorProps: {
      attributes: {
        dir: "ltr",
        class:
          "min-h-[420px] px-6 py-5 focus:outline-none prose-editorial text-foreground leading-[1.8]",
      },
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const imageFile = Array.from(files).find((f) => f.type.startsWith("image/"));
        if (!imageFile) return false;
        event.preventDefault();
        void uploadDroppedImage(imageFile);
        return true;
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = JSON.stringify(editor.getJSON());
    if (current !== valueJson) {
      editor.commands.setContent(safeParseDoc(valueJson), { emitUpdate: false });
    }
  }, [editor, valueJson]);

  const uploadDroppedImage = async (file: File) => {
    if (!editor) return;
    try {
      const fd = new FormData();
      fd.append("files", file);
      fd.append("folder", "articles");
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { items?: MediaAssetItem[]; error?: string };
      if (!res.ok || !data.items?.[0]) {
        throw new Error(data.error ?? "Upload failed");
      }
      const asset = data.items[0];
      editor
        .chain()
        .focus()
        .insertContent({
          type: "editorialImage",
          attrs: {
            src: asset.url,
            alt: asset.altText || asset.originalFilename,
            caption: asset.caption || "",
            align: "center",
            width: "100%",
          },
        })
        .run();
      toast({ title: "Image uploaded to R2 and inserted", variant: "success" });
    } catch (err) {
      toast({
        title: "Image drop upload failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  if (!editor) {
    return (
      <div className="h-[520px] border border-border bg-card p-6 text-sm text-muted-foreground">
        Initializing editorial canvas...
      </div>
    );
  }

  const stats = computeContentStats(valueJson);

  const handleSelectMedia = (asset: MediaAssetItem) => {
    if (mediaPickerMode === "single") {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "editorialImage",
          attrs: {
            src: asset.url,
            alt: asset.altText || asset.originalFilename,
            caption: asset.caption || "",
            align: "center",
            width: "100%",
          },
        })
        .run();
    } else if (mediaPickerMode === "gallery") {
      setGalleryBuffer((prev) => [
        ...prev,
        { src: asset.url, alt: asset.altText || asset.originalFilename, caption: asset.caption || "" },
      ]);
    }
  };

  const insertGalleryBlock = () => {
    if (galleryBuffer.length === 0) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: "imageGallery",
        attrs: {
          images: galleryBuffer,
          columns: galleryBuffer.length >= 3 ? 3 : 2,
        },
      })
      .run();
    setGalleryBuffer([]);
  };

  const isImageSelected = editor.isActive("editorialImage");

  return (
    <div className="border border-border bg-card">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-secondary/40 p-2">
        <ToolbarBtn
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          title="Undo"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          title="Redo"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        {/* Block Level */}
        <Select
          aria-label="Block type"
          value={
            editor.isActive("heading", { level: 1 })
              ? "h1"
              : editor.isActive("heading", { level: 2 })
                ? "h2"
                : editor.isActive("heading", { level: 3 })
                  ? "h3"
                  : editor.isActive("heading", { level: 4 })
                    ? "h4"
                    : editor.isActive("heading", { level: 5 })
                      ? "h5"
                      : editor.isActive("heading", { level: 6 })
                        ? "h6"
                        : "p"
          }
          onChange={(e) => {
            const val = e.target.value;
            if (val === "p") {
              editor.chain().focus().setParagraph().run();
            } else {
              const lvl = Number(val.replace("h", "")) as 1 | 2 | 3 | 4 | 5 | 6;
              editor.chain().focus().toggleHeading({ level: lvl }).run();
            }
          }}
          className="h-7 w-28 px-2 text-xs"
        >
          <option value="p">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
          <option value="h5">Heading 5</option>
          <option value="h6">Heading 6</option>
        </Select>

        {/* Font Family */}
        <Select
          aria-label="Font family"
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              editor.chain().focus().unsetFontFamily().run();
            } else {
              editor.chain().focus().setFontFamily(val).run();
            }
          }}
          className="h-7 w-28 px-2 text-xs"
        >
          <option value="">Default Font</option>
          <option value="Newsreader, Georgia, serif">Editorial Serif</option>
          <option value="Plus Jakarta Sans, sans-serif">Modern Sans</option>
          <option value="JetBrains Mono, monospace">Monospace</option>
        </Select>

        {/* Font Size */}
        <Select
          aria-label="Font size"
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              editor.chain().focus().unsetFontSize().run();
            } else {
              editor.chain().focus().setFontSize(val).run();
            }
          }}
          className="h-7 w-20 px-2 text-xs"
        >
          <option value="">Size</option>
          <option value="14px">14px</option>
          <option value="16px">16px</option>
          <option value="18px">18px</option>
          <option value="20px">20px</option>
          <option value="24px">24px</option>
        </Select>

        {/* Line Spacing */}
        <Select
          aria-label="Line spacing"
          onChange={(e) => {
            const val = e.target.value;
            if (!val) {
              editor.chain().focus().unsetLineHeight().run();
            } else {
              editor.chain().focus().setLineHeight(val).run();
            }
          }}
          className="h-7 w-20 px-2 text-xs"
        >
          <option value="">Leading</option>
          <option value="1.4">1.4×</option>
          <option value="1.65">1.65×</option>
          <option value="1.85">1.85×</option>
          <option value="2.1">2.1×</option>
        </Select>

        <span className="mx-1 h-5 w-px bg-border" />

        <ToolbarBtn
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title="Strikethrough"
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </ToolbarBtn>

        {/* Text Color */}
        <label title="Text Color" className="inline-flex h-7 items-center px-1 cursor-pointer">
          <input
            type="color"
            aria-label="Text color"
            className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
          />
        </label>

        {/* Highlight */}
        <ToolbarBtn
          active={editor.isActive("highlight")}
          onClick={() => editor.chain().focus().toggleHighlight({ color: "#fde68a" }).run()}
          title="Highlight"
        >
          <Highlighter className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        {/* Alignment */}
        <ToolbarBtn
          active={editor.isActive({ textAlign: "left" })}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          title="Align Left"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive({ textAlign: "center" })}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          title="Align Center"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive({ textAlign: "right" })}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          title="Align Right"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive({ textAlign: "justify" })}
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          title="Justify"
        >
          <AlignJustify className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        {/* Lists & Blocks */}
        <ToolbarBtn
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bulleted List"
        >
          <List className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered List"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          title="Blockquote"
        >
          <Quote className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          title="Code Block"
        >
          <Code2 className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          title="Separator"
        >
          <Minus className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("calloutBlock")}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertContent({
                type: "calloutBlock",
                attrs: { tone: "accent" },
                content: [{ type: "paragraph", content: [{ type: "text", text: "Editorial note..." }] }],
              })
              .run()
          }
          title="Callout Block"
        >
          <MessageSquareQuote className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <span className="mx-1 h-5 w-px bg-border" />

        {/* Links, Media, Tables, Embeds, Buttons */}
        <ToolbarBtn
          active={editor.isActive("link")}
          onClick={() => {
            setLinkUrl((editor.getAttributes("link").href as string) || "https://");
            setLinkDialogOpen(true);
          }}
          title="Insert Link"
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => setMediaPickerMode("single")} title="Insert Image from R2">
          <ImageIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => setMediaPickerMode("gallery")} title="Build Image Gallery">
          <Images className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => setVideoDialogOpen(true)} title="Embed Video">
          <Video className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
          title="Insert Table"
        >
          <TableIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => setButtonDialogOpen(true)} title="Insert CTA Button">
          <MousePointerClick className="h-3.5 w-3.5" />
        </ToolbarBtn>
      </div>

      {/* Contextual Table / Image Controls */}
      {(editor.isActive("table") || isImageSelected || galleryBuffer.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/60 px-3 py-1.5 text-xs">
          {editor.isActive("table") && (
            <>
              <span className="font-medium text-muted-foreground">Table:</span>
              <button
                type="button"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                className="hover:text-accent cursor-pointer"
              >
                + Col
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                className="hover:text-accent cursor-pointer"
              >
                + Row
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteTable().run()}
                className="text-destructive hover:underline cursor-pointer"
              >
                Delete Table
              </button>
            </>
          )}

          {isImageSelected && (
            <>
              <span className="font-medium text-muted-foreground">Selected Image:</span>
              <button
                type="button"
                onClick={() => {
                  const attrs = editor.getAttributes("editorialImage");
                  setImgAlign(String(attrs.align ?? "center"));
                  setImgWidth(String(attrs.width ?? "100%"));
                  setImgCaption(String(attrs.caption ?? ""));
                  setImageConfigOpen(true);
                }}
                className="font-medium text-accent hover:underline cursor-pointer"
              >
                Resize / Align / Caption
              </button>
            </>
          )}

          {galleryBuffer.length > 0 && (
            <>
              <span>{galleryBuffer.length} image(s) queued for gallery</span>
              <Button type="button" size="sm" variant="accent" onClick={insertGalleryBlock}>
                Insert Gallery
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setMediaPickerMode("gallery")}
              >
                Add Another
              </Button>
              <button
                type="button"
                onClick={() => setGalleryBuffer([])}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear
              </button>
            </>
          )}
        </div>
      )}

      {/* Editor Canvas */}
      <div className="bg-card">
        <EditorContent editor={editor} />
      </div>

      {/* Footer stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/30 px-4 py-2 text-xs text-muted-foreground">
        <span>Drag images onto the canvas or drag blocks to reorder</span>
        <span className="font-mono">
          {stats.wordCount} words · {stats.readingTimeMinutes} min read
        </span>
      </div>

      {/* Modals */}
      <MediaPickerModal
        open={mediaPickerMode !== null}
        onClose={() => setMediaPickerMode(null)}
        onSelect={handleSelectMedia}
        folder="articles"
      />

      <ModalDialog
        open={linkDialogOpen}
        onClose={() => setLinkDialogOpen(false)}
        title="Insert Hyperlink"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
          />
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
                setLinkDialogOpen(false);
              }}
            >
              Remove Link
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (linkUrl.trim()) {
                  editor.chain().focus().setLink({ href: linkUrl.trim() }).run();
                }
                setLinkDialogOpen(false);
              }}
            >
              Apply Link
            </Button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={videoDialogOpen}
        onClose={() => setVideoDialogOpen(false)}
        title="Embed Video (YouTube)"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <Input
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setVideoDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (videoUrl.trim()) {
                  editor.commands.setYoutubeVideo({ src: videoUrl.trim() });
                }
                setVideoUrl("");
                setVideoDialogOpen(false);
              }}
            >
              Embed Video
            </Button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={buttonDialogOpen}
        onClose={() => setButtonDialogOpen(false)}
        title="Insert Button Block"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Button Label</label>
            <Input value={btnLabel} onChange={(e) => setBtnLabel(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Target URL</label>
            <Input value={btnHref} onChange={(e) => setBtnHref(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Style</label>
            <Select
              value={btnVariant}
              onChange={(e) => setBtnVariant(e.target.value as "primary" | "accent")}
            >
              <option value="accent">Accent</option>
              <option value="primary">Primary</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setButtonDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .insertContent({
                    type: "buttonBlock",
                    attrs: { label: btnLabel, href: btnHref, variant: btnVariant },
                  })
                  .run();
                setButtonDialogOpen(false);
              }}
            >
              Insert Button
            </Button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={imageConfigOpen}
        onClose={() => setImageConfigOpen(false)}
        title="Image Layout & Caption"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Alignment</label>
            <Select value={imgAlign} onChange={(e) => setImgAlign(e.target.value)}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Width</label>
            <Select value={imgWidth} onChange={(e) => setImgWidth(e.target.value)}>
              <option value="25%">25%</option>
              <option value="50%">50%</option>
              <option value="75%">75%</option>
              <option value="100%">100% (Full)</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Caption</label>
            <Input value={imgCaption} onChange={(e) => setImgCaption(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setImageConfigOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .updateAttributes("editorialImage", {
                    align: imgAlign,
                    width: imgWidth,
                    caption: imgCaption,
                  })
                  .run();
                setImageConfigOpen(false);
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
