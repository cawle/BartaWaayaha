import { requireAdmin } from "@/lib/auth/session";
import { TagsManager } from "@/components/admin/tags-manager";

export const dynamic = "force-dynamic";

export default async function AdminTagsPage() {
  await requireAdmin("tags.manage");
  return <TagsManager />;
}
