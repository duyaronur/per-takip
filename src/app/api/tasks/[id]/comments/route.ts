import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createErrorResponse, writeAuditLog, getClientIp } from "@/lib/api/helpers";

const addCommentSchema = z.object({
  body: z.string().min(1, "Yorum boş olamaz").max(1000),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { id } = await params;

    let taskQuery = supabase.from("tasks").select("id").eq("id", id).eq("is_deleted", false);
    if (currentUser.role === "employee") {
      taskQuery = taskQuery.eq("assigned_to_user_id", currentUser.id);
    }
    const { data: task } = await taskQuery.maybeSingle();
    if (!task) return createErrorResponse("Görev bulunamadı", 404);

    const { data: comments, error } = await supabase
      .from("task_comments")
      .select("*, user:users!user_id(id, full_name, role)")
      .eq("task_id", id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    const mapped = (comments ?? []).map(({ comment, ...rest }: { comment: string; [key: string]: unknown }) => ({ ...rest, body: comment }));
    return NextResponse.json(mapped);
  } catch (error) {
    console.error("GET /api/tasks/[id]/comments error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { id } = await params;
    const body = await req.json();
    const parsed = addCommentSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz istek",
        400
      );
    }

    let taskQuery = supabase.from("tasks").select("id").eq("id", id).eq("is_deleted", false);
    if (currentUser.role === "employee") {
      taskQuery = taskQuery.eq("assigned_to_user_id", currentUser.id);
    }
    const { data: task } = await taskQuery.maybeSingle();
    if (!task) return createErrorResponse("Görev bulunamadı", 404);

    const { data: comment, error } = await supabase
      .from("task_comments")
      .insert({
        id: crypto.randomUUID(),
        task_id: id,
        user_id: currentUser.id,
        comment: parsed.data.body,
      })
      .select("*, user:users!user_id(id, full_name, role)")
      .single();

    if (error) throw error;

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task_comment",
      entityId: comment.id,
      action: "comment.created",
      newValues: { task_id: id, comment: parsed.data.body },
      ipAddress: getClientIp(req),
    });

    const { comment: commentText, ...commentRest } = comment as { comment: string; [key: string]: unknown };
    return NextResponse.json({ ...commentRest, body: commentText }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks/[id]/comments error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
