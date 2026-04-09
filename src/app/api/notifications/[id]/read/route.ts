import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createErrorResponse } from "@/lib/api/helpers";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { id } = await params;
    const { data: notification } = await supabase
      .from("notifications")
      .select("id")
      .eq("id", id)
      .eq("user_id", currentUser.id)
      .maybeSingle();
    if (!notification) return createErrorResponse("Bildirim bulunamadı", 404);

    const { data: updated, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/notifications/[id]/read error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
