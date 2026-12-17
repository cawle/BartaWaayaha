import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createDb, type Database } from "@/db";

export interface CloudflareBindings {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  ASSETS: Fetcher;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  ADMIN_SETUP_TOKEN?: string;
  SESSION_SECRET?: string;
}

/**
 * Retrieve the Cloudflare Worker context asynchronously so it works safely
 * across Server Components, Route Handlers, and Server Actions.
 */
export async function getCloudflareEnv(): Promise<CloudflareBindings> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as CloudflareBindings;
}

/**
 * Read a configuration secret from Cloudflare bindings (.dev.vars / Worker secrets)
 * with fallback to process.env (.env.local).
 */
export async function getEnvSecret(
  key: "ADMIN_EMAIL" | "ADMIN_PASSWORD" | "ADMIN_PASSWORD_HASH" | "ADMIN_SETUP_TOKEN" | "SESSION_SECRET"
): Promise<string | undefined> {
  try {
    const env = await getCloudflareEnv();
    const bindingValue = env?.[key];
    if (typeof bindingValue === "string" && bindingValue.trim().length > 0) {
      return bindingValue.trim();
    }
  } catch {
    // Fallback to process.env outside Worker request context
  }
  const procValue = process.env[key];
  return typeof procValue === "string" && procValue.trim().length > 0 ? procValue.trim() : undefined;
}

/**
 * Get a Drizzle ORM database instance connected to the Cloudflare D1 binding.
 */
export async function getDb(): Promise<Database> {
  const env = await getCloudflareEnv();
  return createDb(env.DB);
}

/**
 * Get the Cloudflare R2 bucket binding for media uploads and serving.
 */
export async function getMediaBucket(): Promise<R2Bucket> {
  const env = await getCloudflareEnv();
  return env.MEDIA_BUCKET;
}
