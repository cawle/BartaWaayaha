import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getClientIp,
  getCurrentAdmin,
  logAdminActivity,
  revokeCurrentSession,
  verifySameOriginRequest,
} from "@/lib/auth/session";

export async function POST(request: Request) {
  const sameOrigin = await verifySameOriginRequest(request);
  if (!sameOrigin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const admin = await getCurrentAdmin();
  await revokeCurrentSession();
  await clearSessionCookie();

  if (admin) {
    const ip = await getClientIp();
    await logAdminActivity({
      adminId: admin.id,
      action: "admin.logout",
      entityType: "session",
      summary: `Administrator ${admin.email} signed out`,
      ipAddress: ip,
    });
  }

  return NextResponse.json({ ok: true });
}
