import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { createErrorResponse, writeAuditLog, getClientIp } from "@/lib/api/helpers";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mevcut şifre zorunludur"),
  newPassword: z
    .string()
    .min(8, "Yeni şifre en az 8 karakter olmalıdır")
    .max(100),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return createErrorResponse("Yetkisiz erişim", 401);

    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz istek",
        400
      );
    }

    const { currentPassword, newPassword } = parsed.data;

    const { data: dbUser } = await supabase
      .from("users")
      .select("id, password_hash")
      .eq("id", user.id)
      .single();
    if (!dbUser) return createErrorResponse("Kullanıcı bulunamadı", 404);

    const valid = await verifyPassword(currentPassword, dbUser.password_hash);
    if (!valid) {
      return createErrorResponse("Mevcut şifre hatalı", 400);
    }

    const newHash = await hashPassword(newPassword);
    await supabase
      .from("users")
      .update({ password_hash: newHash, updated_at: new Date().toISOString() })
      .eq("id", user.id);

    await writeAuditLog({
      actorUserId: user.id,
      entityType: "user",
      entityId: user.id,
      action: "user.password_changed",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Change password error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
