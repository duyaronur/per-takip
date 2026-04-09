import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import {
  createErrorResponse,
  writeAuditLog,
  recordTaskStatusChange,
  createNotification,
  getClientIp,
} from "@/lib/api/helpers";
import { TaskStatus } from "@/types";

const approveSchema = z.object({
  note: z.string().max(500).optional().nullable(),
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
    const parsed = approveSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse("Geçersiz istek", 400);
    }

    const { data: task } = await supabase
      .from("tasks")
      .select("id, status, title, assigned_to_user_id")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();
    if (!task) return createErrorResponse("Görev bulunamadı", 404);

    if (task.status !== TaskStatus.submitted) {
      return createErrorResponse(
        "Sadece onay bekleyen görevler onaylanabilir",
        400
      );
    }

    const { data: updated, error } = await supabase
      .from("tasks")
      .update({
        status: TaskStatus.approved,
        approved_completed_at: new Date().toISOString(),
        approval_note: parsed.data.note || null,
        rejection_note: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await recordTaskStatusChange({
      taskId: id,
      oldStatus: TaskStatus.submitted,
      newStatus: TaskStatus.approved,
      changedByUserId: currentUser.id,
      note: parsed.data.note || "Görev onaylandı",
    });

    await createNotification({
      userId: task.assigned_to_user_id,
      title: "Göreviniz onaylandı",
      message: `"${task.title}" görevi onaylandı.${parsed.data.note ? ` Not: ${parsed.data.note}` : ""}`,
      type: "task_approved",
      relatedTaskId: id,
    });

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task",
      entityId: id,
      action: "task.approved",
      oldValues: { status: TaskStatus.submitted },
      newValues: { status: TaskStatus.approved, note: parsed.data.note },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("POST /api/tasks/[id]/approve error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
