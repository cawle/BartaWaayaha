import { eq } from "drizzle-orm";
import { siteSettings } from "@/db/schema";
import { getDb } from "@/lib/cloudflare";

export interface SiteSettingsConfig {
  siteName: string;
  siteTagline: string;
  contactEmail: string;
  footerNote: string;
  moderateComments: boolean;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  siteName: "BartaWaayaha",
  siteTagline: "Independent essays, reporting, cultural criticism, and contemporary ideas.",
  contactEmail: "editorial@bartawaayaha.com",
  footerNote: "Independent Digital Magazine.",
  moderateComments: true,
};

const SETTINGS_KEY = "general";

export async function getSiteSettings(): Promise<SiteSettingsConfig> {
  try {
    const db = await getDb();
    const [row] = await db
      .select({ valueJson: siteSettings.valueJson })
      .from(siteSettings)
      .where(eq(siteSettings.key, SETTINGS_KEY))
      .limit(1);

    if (!row) return DEFAULT_SITE_SETTINGS;

    const parsed = JSON.parse(row.valueJson) as Partial<SiteSettingsConfig>;
    return {
      siteName: parsed.siteName?.trim() || DEFAULT_SITE_SETTINGS.siteName,
      siteTagline: parsed.siteTagline?.trim() || DEFAULT_SITE_SETTINGS.siteTagline,
      contactEmail: parsed.contactEmail?.trim() || DEFAULT_SITE_SETTINGS.contactEmail,
      footerNote: parsed.footerNote?.trim() || DEFAULT_SITE_SETTINGS.footerNote,
      moderateComments:
        typeof parsed.moderateComments === "boolean"
          ? parsed.moderateComments
          : DEFAULT_SITE_SETTINGS.moderateComments,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(
  next: SiteSettingsConfig,
  adminId: string
): Promise<SiteSettingsConfig> {
  const db = await getDb();
  const valueJson = JSON.stringify(next);

  const [existing] = await db
    .select({ id: siteSettings.id })
    .from(siteSettings)
    .where(eq(siteSettings.key, SETTINGS_KEY))
    .limit(1);

  if (existing) {
    await db
      .update(siteSettings)
      .set({ valueJson, updatedById: adminId })
      .where(eq(siteSettings.id, existing.id));
  } else {
    await db.insert(siteSettings).values({
      key: SETTINGS_KEY,
      valueJson,
      updatedById: adminId,
    });
  }

  return next;
}
