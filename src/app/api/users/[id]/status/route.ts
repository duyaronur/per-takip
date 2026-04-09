import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import {
  createErrorResponse,
  writeAuditLog,
  getClientIp,
} from "@/lib/api/helpers";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const { id } = await params;
    const body = await req.json();
    const { is_active } = body;

    if (typeof is_active !== "boolean") {
      return createErrorResponse("is_active alanı boolean olmalıdır", 400);
    }

    // Cannot deactivate yourself
    if (id === currentUser.id && !is_active) {
      return createErrorResponse("Kendi hesabınızı pasif yapamazsınız", 400);
    }

    const { data: user } = await supabase
      .from("users")
      .select("id, is_active")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!user) return createErrorResponse("Kullanıcı bulunamadı", 404);

    const { data: updated, error } = await supabase
      .from("users")
      .update({ is_active, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, is_active")
      .single();

    if (error) throw error;

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "user",
      entityId: id,
      action: is_active ? "user.activated" : "user.deactivated",
      oldValues: { is_active: user.is_active },
      newValues: { is_active },
      ipAddress: getClientIp(req),
    });

    // Revoke sessions if deactivated
    if (!is_active) {
      await supabase
        .from("sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("user_id", id)
        .is("revoked_at", null);
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/users/[id]/status error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
