import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createErrorResponse } from "@/lib/api/helpers";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { searchParams } = new URL(req.url);
    const onlyUnread = searchParams.get("unread") === "true";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get("pageSize") || "20")));

    let countQuery = supabase.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", currentUser.id);
    let dataQuery = supabase.from("notifications").select("*").eq("user_id", currentUser.id);

    if (onlyUnread) {
      countQuery = countQuery.eq("is_read", false);
      dataQuery = dataQuery.eq("is_read", false);
    }

    const { count: total } = await countQuery;
    const { data: notifications, error } = await dataQuery
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (error) throw error;

    return NextResponse.json({
      data: notifications ?? [],
      total: total ?? 0,
      page,
      pageSize,
      totalPages: Math.ceil((total ?? 0) / pageSize),
    });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
