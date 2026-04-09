import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import {
  createErrorResponse,
  writeAuditLog,
  getClientIp,
} from "@/lib/api/helpers";
const updateUserSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  username: z.string().min(3).max(50).optional().nullable(),
  role: z.enum(["owner", "employee"]).optional(),
  department: z.string().max(100).optional().nullable(),
  is_active: z.boolean().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const { id } = await params;
    const { data: user } = await supabase
      .from("users")
      .select("id, full_name, email, username, role, department, is_active, last_login_at, created_at, updated_at")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();

    if (!user) return createErrorResponse("Kullanıcı bulunamadı", 404);

    return NextResponse.json(user);
  } catch (error) {
    console.error("GET /api/users/[id] error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}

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
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz form verisi",
        400
      );
    }

    const { data: existing } = await supabase
      .from("users")
      .select("id, full_name, email, role, department")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!existing) return createErrorResponse("Kullanıcı bulunamadı", 404);

    const updateData = parsed.data;

    // Check email conflict
    if (updateData.email) {
      const { data: emailConflict } = await supabase
        .from("users")
        .select("id")
        .eq("email", updateData.email.toLowerCase())
        .neq("id", id)
        .is("deleted_at", null)
        .maybeSingle();
      if (emailConflict)
        return createErrorResponse("Bu email zaten kullanımda", 409);
      updateData.email = updateData.email.toLowerCase();
    }

    const { data: updated, error } = await supabase
      .from("users")
      .update({ ...updateData, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, full_name, email, username, role, department, is_active, updated_at")
      .single();

    if (error) throw error;

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "user",
      entityId: id,
      action: "user.updated",
      oldValues: {
        full_name: existing.full_name,
        email: existing.email,
        role: existing.role,
        department: existing.department,
      },
      newValues: updateData as Record<string, unknown>,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/users/[id] error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
