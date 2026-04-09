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

const rejectSchema = z.object({
  rejection_note: z
    .string()
    .min(5, "Red nedeni en az 5 karakter olmalıdır")
    .max(500),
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
    const parsed = rejectSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Red nedeni zorunludur",
        400
      );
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
        "Sadece onay bekleyen görevler reddedilebilir",
        400
      );
    }

    const { data: updated, error } = await supabase
      .from("tasks")
      .update({
        status: TaskStatus.rejected,
        rejection_note: parsed.data.rejection_note,
        approved_completed_at: null,
        submitted_completed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await recordTaskStatusChange({
      taskId: id,
      oldStatus: TaskStatus.submitted,
      newStatus: TaskStatus.rejected,
      changedByUserId: currentUser.id,
      note: parsed.data.rejection_note,
    });

    await createNotification({
      userId: task.assigned_to_user_id,
      title: "Göreviniz reddedildi",
      message: `"${task.title}" görevi reddedildi. Neden: ${parsed.data.rejection_note}`,
      type: "task_rejected",
      relatedTaskId: id,
    });

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task",
      entityId: id,
      action: "task.rejected",
      oldValues: { status: TaskStatus.submitted },
      newValues: {
        status: TaskStatus.rejected,
        rejection_note: parsed.data.rejection_note,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("POST /api/tasks/[id]/reject error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
