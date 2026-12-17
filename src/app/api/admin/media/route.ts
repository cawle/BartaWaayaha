import { NextResponse } from "next/server";
import { and, desc, eq, like, or } from "drizzle-orm";
import { media } from "@/db/schema";
import { getDb, getMediaBucket } from "@/lib/cloudflare";
import { getClientIp, logAdminActivity, requireAdminApi } from "@/lib/auth/session";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "file";
}

function sanitizeFolder(folder: string): string {
  const cleaned = folder
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "general";
}

export async function GET(request: Request) {
  const guard = await requireAdminApi(request, "media.read");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const folder = (searchParams.get("folder") ?? "").trim();
  const type = (searchParams.get("type") ?? "").trim();
  const q = (searchParams.get("q") ?? "").trim();

  const conditions = [];
  if (folder && folder !== "all") {
    conditions.push(eq(media.folder, folder));
  }
  if (type === "image") {
    conditions.push(like(media.mimeType, "image/%"));
  } else if (type === "video") {
    conditions.push(like(media.mimeType, "video/%"));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(media.originalFilename, pattern),
        like(media.altText, pattern),
        like(media.caption, pattern)
      )
    );
  }

  const db = await getDb();
  const items = await db
    .select()
    .from(media)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(media.createdAt))
    .limit(120);

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi(request, "media.upload");
  if (!guard.ok) return guard.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const folder = sanitizeFolder(String(formData.get("folder") ?? "general"));
  const defaultAlt = String(formData.get("altText") ?? "").trim().slice(0, 300);
  const defaultCaption = String(formData.get("caption") ?? "").trim().slice(0, 500);
  const widthVal = Number(formData.get("width"));
  const heightVal = Number(formData.get("height"));
  const width = Number.isFinite(widthVal) && widthVal > 0 ? Math.round(widthVal) : null;
  const height = Number.isFinite(heightVal) && heightVal > 0 ? Math.round(heightVal) : null;

  const uploadedFiles = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  const singleFile = formData.get("file");
  if (uploadedFiles.length === 0 && singleFile instanceof File) {
    uploadedFiles.push(singleFile);
  }

  if (uploadedFiles.length === 0) {
    return NextResponse.json({ error: "No files provided for upload" }, { status: 400 });
  }

  const bucket = await getMediaBucket();
  const db = await getDb();
  const created = [];

  for (const file of uploadedFiles) {
    const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
    const isVideo = ALLOWED_VIDEO_TYPES.has(file.type);

    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type || file.name}` },
        { status: 400 }
      );
    }

    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size <= 0 || file.size > maxBytes) {
      return NextResponse.json(
        {
          error: `File "${file.name}" exceeds maximum allowed size (${
            isVideo ? "50 MB" : "10 MB"
          }).`,
        },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const safeName = sanitizeFilename(file.name);
    const now = new Date();
    const ym = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const objectKey = `${folder}/${ym}/${id}-${safeName}`;
    const url = `/api/media/${objectKey}`;

    const buffer = await file.arrayBuffer();
    await bucket.put(objectKey, buffer, {
      httpMetadata: {
        contentType: file.type,
      },
      customMetadata: {
        originalFilename: file.name,
        uploadedBy: guard.admin.id,
      },
    });

    const record = {
      id,
      objectKey,
      url,
      filename: safeName,
      originalFilename: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      width,
      height,
      folder,
      altText: defaultAlt,
      caption: defaultCaption,
      uploadedById: guard.admin.id,
    };

    await db.insert(media).values(record);
    created.push(record);
  }

  const ip = await getClientIp();
  await logAdminActivity({
    adminId: guard.admin.id,
    action: "media.upload",
    entityType: "media",
    entityId: created[0]?.id ?? null,
    summary: `Uploaded ${created.length} media file(s) to "${folder}"`,
    ipAddress: ip,
  });

  return NextResponse.json({ items: created }, { status: 201 });
}
