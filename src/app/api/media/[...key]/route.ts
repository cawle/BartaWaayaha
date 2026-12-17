import { NextResponse } from "next/server";
import { getMediaBucket } from "@/lib/cloudflare";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const objectKey = key.join("/");
  if (!objectKey || objectKey.includes("..")) {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }

  try {
    const bucket = await getMediaBucket();
    const object = await bucket.get(objectKey);
    if (!object) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    const headers = new Headers();
    const contentType = object.httpMetadata?.contentType ?? "application/octet-stream";
    headers.set("Content-Type", contentType);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-Content-Type-Options", "nosniff");
    if (object.etag) {
      headers.set("ETag", object.etag);
    }

    return new NextResponse(object.body, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch media" }, { status: 500 });
  }
}
