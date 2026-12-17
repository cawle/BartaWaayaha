import { requireAdmin } from "@/lib/auth/session";
import { CategoriesManager } from "@/components/admin/categories-manager";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin("categories.manage");
  return <CategoriesManager />;
}
