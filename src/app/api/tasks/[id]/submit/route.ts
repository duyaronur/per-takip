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

const submitSchema = z.object({
  completed_at: z.string().datetime("Geçerli bir tarih/saat girin"),
  note: z.string().max(500).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { id } = await params;
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz istek",
        400
      );
    }

    const { data: task } = await supabase
      .from("tasks")
      .select("id, status, title, assigned_to_user_id, assignee:users!assigned_to_user_id(id, full_name)")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();
    if (!task) return createErrorResponse("Görev bulunamadı", 404);

    // Employee can only submit their own task
    if (currentUser.role === "employee" && task.assigned_to_user_id !== currentUser.id) {
      return createErrorResponse("Bu göreve erişim izniniz yok", 403);
    }

    // Can only submit in_progress or pending tasks
    if (
      task.status !== TaskStatus.in_progress &&
      task.status !== TaskStatus.pending &&
      task.status !== TaskStatus.rejected
    ) {
      return createErrorResponse(
        "Bu durumdaki görev tamamlama bildirisi gönderilemez",
        400
      );
    }

    const completedAt = new Date(parsed.data.completed_at);
    if (completedAt > new Date()) {
      return createErrorResponse(
        "Tamamlanma tarihi gelecekte olamaz",
        400
      );
    }

    const oldStatus = task.status;

    const { data: updated, error } = await supabase
      .from("tasks")
      .update({
        status: TaskStatus.submitted,
        submitted_completed_at: completedAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*, assignee:users!assigned_to_user_id(id, full_name)")
      .single();

    if (error) throw error;

    await recordTaskStatusChange({
      taskId: id,
      oldStatus,
      newStatus: TaskStatus.submitted,
      changedByUserId: currentUser.id,
      note: parsed.data.note || "Tamamlandı olarak bildirildi",
    });

    // Get owner user(s) for notification
    const { data: owners } = await supabase
      .from("users")
      .select("id")
      .eq("role", "owner")
      .eq("is_active", true)
      .is("deleted_at", null);

    const assigneeName = (task.assignee as { full_name?: string } | null)?.full_name ?? "";

    for (const owner of owners ?? []) {
      await createNotification({
        userId: owner.id,
        title: "Görev onay bekliyor",
        message: `${assigneeName} "${task.title}" görevini tamamlandı olarak işaretledi. Onay bekleniyor.`,
        type: "task_submitted",
        relatedTaskId: id,
      });
    }

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task",
      entityId: id,
      action: "task.submitted",
      oldValues: { status: oldStatus },
      newValues: { status: TaskStatus.submitted, completed_at: completedAt },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("POST /api/tasks/[id]/submit error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
