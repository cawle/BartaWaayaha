import { redirect } from "next/navigation";
import { ensureInitialAdminFromEnv, getCurrentAdmin } from "@/lib/auth/session";
import { AdminLoginForm } from "@/components/admin/auth-forms";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  await ensureInitialAdminFromEnv();
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect("/admin");
  }

  return <AdminLoginForm />;
}
