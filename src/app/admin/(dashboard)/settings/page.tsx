import { requireAdmin } from "@/lib/auth/session";
import { getSiteSettings } from "@/lib/settings";
import { SettingsManager } from "@/components/admin/settings-manager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [admin, site] = await Promise.all([
    requireAdmin("settings.manage"),
    getSiteSettings(),
  ]);

  return (
    <SettingsManager
      initialSite={site}
      initialAccount={{
        name: admin.name,
        email: admin.email,
        bio: admin.bio ?? "",
      }}
    />
  );
}
