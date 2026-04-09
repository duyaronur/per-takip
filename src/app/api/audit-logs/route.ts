import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createErrorResponse } from "@/lib/api/helpers";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const { searchParams } = new URL(req.url);
    const entity_type = searchParams.get("entity_type");
    const action = searchParams.get("action");
    const actor_id = searchParams.get("actor_id");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20")));

    const buildQuery = (q: ReturnType<typeof supabase.from>) => {
      let query = q;
      if (entity_type) query = query.eq("entity_type", entity_type);
      if (action) query = query.ilike("action", `%${action}%`);
      if (actor_id) query = query.eq("actor_user_id", actor_id);
      return query;
    };

    const { count: total } = await buildQuery(supabase.from("audit_logs").select("*", { count: "exact", head: true }));

    const { data: logs, error } = await buildQuery(
      supabase.from("audit_logs").select("*, actor:users!actor_user_id(id, full_name, email, role)")
    )
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (error) throw error;

    return NextResponse.json({
      data: logs ?? [],
      total: total ?? 0,
      page,
      pageSize,
      totalPages: Math.ceil((total ?? 0) / pageSize),
    });
  } catch (error) {
    console.error("GET /api/audit-logs error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
