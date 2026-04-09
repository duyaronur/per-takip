import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { hashPassword } from "@/lib/auth/password";
import {
  createErrorResponse,
  writeAuditLog,
  getClientIp,
} from "@/lib/api/helpers";

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalı")
    .max(100),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const { id } = await params;
    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz istek",
        400
      );
    }

    const { data: user } = await supabase
      .from("users")
      .select("id, email")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!user) return createErrorResponse("Kullanıcı bulunamadı", 404);

    const newHash = await hashPassword(parsed.data.newPassword);
    const { error: updateError } = await supabase
      .from("users")
      .update({ password_hash: newHash, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (updateError) throw updateError;

    // Revoke all active sessions
    await supabase
      .from("sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", id)
      .is("revoked_at", null);

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "user",
      entityId: id,
      action: "user.password_reset",
      newValues: { resetBy: currentUser.email },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/users/[id]/reset-password error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
