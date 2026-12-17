import { hasPermission } from "@/lib/auth/rbac";
import { requireAdmin } from "@/lib/auth/session";
import { MediaLibraryManager } from "@/components/admin/media-library-manager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const admin = await requireAdmin("media.read");

  return (
    <MediaLibraryManager
      canUpload={hasPermission(admin.role, "media.upload")}
      canEdit={hasPermission(admin.role, "media.edit")}
      canDelete={hasPermission(admin.role, "media.delete")}
    />
  );
}
