import { mergeAttributes, Node } from "@tiptap/core";

export const EditorialImage = Node.create({
  name: "editorialImage",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: "" },
      alt: { default: "" },
      caption: { default: "" },
      align: { default: "center" },
      width: { default: "100%" },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-type="editorial-image"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const align = String(HTMLAttributes.align ?? "center");
    const width = String(HTMLAttributes.width ?? "100%");
    const caption = String(HTMLAttributes.caption ?? "");

    const alignClass =
      align === "left"
        ? "me-auto"
        : align === "right"
          ? "ms-auto"
          : "mx-auto";

    return [
      "figure",
      mergeAttributes(
        { "data-type": "editorial-image" },
        {
          class: `my-6 ${alignClass}`,
          style: `width: ${width}; max-width: 100%;`,
        }
      ),
      [
        "img",
        {
          src: HTMLAttributes.src,
          alt: HTMLAttributes.alt ?? "",
          class: "w-full h-auto rounded-sm border border-border",
        },
      ],
      ...(caption
        ? [
            [
              "figcaption",
              { class: "mt-2 text-center text-xs text-muted-foreground" },
              caption,
            ],
          ]
        : []),
    ];
  },
});

export const CalloutBlock = Node.create({
  name: "calloutBlock",
  group: "block",
  content: "block+",
  draggable: true,

  addAttributes() {
    return {
      tone: { default: "note" },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const tone = String(HTMLAttributes.tone ?? "note");
    const borderClass =
      tone === "warning"
        ? "border-amber-600/60 bg-amber-50/40 dark:bg-amber-950/20"
        : tone === "accent"
          ? "border-accent bg-accent/5"
          : "border-border bg-secondary/50";

    return [
      "div",
      mergeAttributes({ "data-type": "callout-block" }, { class: `my-5 border-s-2 px-4 py-3 ${borderClass}` }),
      0,
    ];
  },
});

export const ButtonBlock = Node.create({
  name: "buttonBlock",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      label: { default: "Read More" },
      href: { default: "/" },
      variant: { default: "primary" },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="button-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const label = String(HTMLAttributes.label ?? "Read More");
    const variant = String(HTMLAttributes.variant ?? "primary");
    const btnClass =
      variant === "accent"
        ? "inline-block rounded-sm bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground no-underline"
        : "inline-block rounded-sm bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground no-underline";

    return [
      "div",
      mergeAttributes({ "data-type": "button-block" }, { class: "my-5" }),
      ["span", { class: btnClass }, label],
    ];
  },
});

export const ImageGallery = Node.create({
  name: "imageGallery",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      images: { default: [] as Array<{ src: string; alt?: string; caption?: string }> },
      columns: { default: 2 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="image-gallery"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const images = Array.isArray(HTMLAttributes.images)
      ? (HTMLAttributes.images as Array<{ src: string; alt?: string }>)
      : [];
    const cols = Number(HTMLAttributes.columns ?? 2) === 3 ? "grid-cols-3" : "grid-cols-2";

    return [
      "div",
      mergeAttributes({ "data-type": "image-gallery" }, { class: `my-6 grid gap-3 ${cols}` }),
      ...images.map((img) => [
        "img",
        {
          src: img.src,
          alt: img.alt ?? "",
          class: "aspect-[4/3] w-full rounded-sm border border-border object-cover",
        },
      ]),
    ];
  },
});
