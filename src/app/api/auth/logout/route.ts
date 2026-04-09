import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/db/supabase-admin";
import { getSessionToken, hashToken, clearSessionCookie } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { writeAuditLog, getClientIp } from "@/lib/api/helpers";

export async function POST(req: NextRequest) {
  try {
    const token = await getSessionToken();
    const user = await getCurrentUser();

    if (token) {
      const tokenHash = hashToken(token);
      await supabase
        .from("sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("token_hash", tokenHash)
        .is("revoked_at", null);
    }

    if (user) {
      await writeAuditLog({
        actorUserId: user.id,
        entityType: "session",
        entityId: user.id,
        action: "auth.logout",
        ipAddress: getClientIp(req),
        userAgent: req.headers.get("user-agent") || undefined,
      });
    }

    await clearSessionCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout error:", error);
    // Still clear cookie even on error
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  }
}
