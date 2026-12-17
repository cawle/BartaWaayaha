import { NextResponse } from "next/server";
import { getPermissionsForRole } from "@/lib/auth/rbac";
import { getCurrentAdmin } from "@/lib/auth/session";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  return NextResponse.json({
    admin,
    permissions: getPermissionsForRole(admin.role),
  });
}
