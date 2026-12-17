import { requireAdmin } from "@/lib/auth/session";
import { CommentsManager } from "@/components/admin/comments-manager";

export const dynamic = "force-dynamic";

export default async function AdminCommentsPage() {
  await requireAdmin("comments.moderate");
  return <CommentsManager />;
}
