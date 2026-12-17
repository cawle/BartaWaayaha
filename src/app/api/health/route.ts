import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getCloudflareEnv } from "@/lib/cloudflare";
import { createDb } from "@/db";

export async function GET() {
  try {
    const env = await getCloudflareEnv();
    const hasD1 = Boolean(env?.DB);
    const hasR2 = Boolean(env?.MEDIA_BUCKET);

    let dbHealthy = false;
    if (env?.DB) {
      const db = createDb(env.DB);
      await db.run(sql`SELECT 1`);
      dbHealthy = true;
    }

    return NextResponse.json(
      {
        status: dbHealthy && hasR2 ? "ok" : "degraded",
        bindings: {
          d1: hasD1,
          d1QueryOk: dbHealthy,
          r2: hasR2,
        },
        timestamp: new Date().toISOString(),
      },
      { status: dbHealthy ? 200 : 503 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Health check failed",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
