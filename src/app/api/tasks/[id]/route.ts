import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import {
  createErrorResponse,
  writeAuditLog,
  recordTaskStatusChange,
  getClientIp,
} from "@/lib/api/helpers";
import { TaskStatus, Priority } from "@/types";

const userCols = "id, full_name, email, department, role";

const updateTaskSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  assigned_to_user_id: z.string().uuid().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  status: z
    .enum(["pending", "in_progress", "submitted", "approved", "rejected", "cancelled"])
    .optional(),
  start_at: z.string().datetime().optional(),
  due_at: z.string().datetime().optional(),
  department: z.string().max(100).optional().nullable(),
  tags: z.array(z.string()).optional(),
  extra_note: z.string().max(1000).optional().nullable(),
  attachment_url: z.string().url().optional().nullable(),
});

async function getTaskForUser(taskId: string, userId: string, role: string) {
  let query = supabase
    .from("tasks")
    .select(`
      *,
      assignee:users!assigned_to_user_id(${userCols}),
      creator:users!created_by_user_id(${userCols}),
      status_history:task_status_history(*, changed_by_user:users!changed_by_user_id(${userCols})),
      comments:task_comments(*, user:users!user_id(id, full_name, role))
    `)
    .eq("id", taskId)
    .eq("is_deleted", false);

  if (role === "employee") {
    query = query.eq("assigned_to_user_id", userId);
  }

  const { data: task } = await query.maybeSingle();
  if (!task) return null;

  // Rename keys to match client expectations
  const { assignee, creator, status_history, ...taskRest } = task as Record<string, unknown> & {
    assignee: unknown;
    creator: unknown;
    status_history: { changed_at: string }[];
    tags: string[] | null;
  };
  const result = {
    ...taskRest,
    tags: (taskRest as { tags?: string[] | null }).tags ?? [],
    assignedUser: assignee,
    createdByUser: creator,
    statusHistory: (status_history ?? []).sort(
      (a: { changed_at: string }, b: { changed_at: string }) =>
        new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime()
    ),
    comments: (task.comments ?? [])
      .sort(
        (a: { created_at: string }, b: { created_at: string }) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
      .map(({ comment, ...rest }: { comment: string; [key: string]: unknown }) => ({ ...rest, body: comment })),
    _count: { comments: (task.comments ?? []).length },
  };
  return result;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { id } = await params;
    const task = await getTaskForUser(id, currentUser.id, currentUser.role);
    if (!task) return createErrorResponse("Görev bulunamadı", 404);

    return NextResponse.json(task);
  } catch (error) {
    console.error("GET /api/tasks/[id] error:", error);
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
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz form verisi",
        400
      );
    }

    const { data: existing } = await supabase
      .from("tasks")
      .select("id, title, status, priority")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();
    if (!existing) return createErrorResponse("Görev bulunamadı", 404);

    const updateData = parsed.data;

    if (updateData.start_at && updateData.due_at) {
      if (new Date(updateData.due_at) <= new Date(updateData.start_at)) {
        return createErrorResponse(
          "Bitiş tarihi başlangıç tarihinden sonra olmalıdır",
          400
        );
      }
    }

    if (updateData.assigned_to_user_id) {
      const { data: assignee } = await supabase
        .from("users")
        .select("id")
        .eq("id", updateData.assigned_to_user_id)
        .is("deleted_at", null)
        .eq("is_active", true)
        .maybeSingle();
      if (!assignee)
        return createErrorResponse("Geçerli aktif bir kullanıcı seçin", 404);
    }

    const oldStatus = existing.status;

    const updatePayload: Record<string, unknown> = {
      ...updateData,
      updated_at: new Date().toISOString(),
    };
    if (updateData.start_at) updatePayload.start_at = new Date(updateData.start_at).toISOString();
    if (updateData.due_at) updatePayload.due_at = new Date(updateData.due_at).toISOString();

    const { data: task, error } = await supabase
      .from("tasks")
      .update(updatePayload)
      .eq("id", id)
      .select(`*, assignee:users!assigned_to_user_id(${userCols}), creator:users!created_by_user_id(${userCols})`)
      .single();

    if (error) throw error;

    if (updateData.status && updateData.status !== oldStatus) {
      await recordTaskStatusChange({
        taskId: task.id,
        oldStatus,
        newStatus: updateData.status,
        changedByUserId: currentUser.id,
      });
    }

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task",
      entityId: task.id,
      action: "task.updated",
      oldValues: {
        title: existing.title,
        status: existing.status,
        priority: existing.priority,
      },
      newValues: updateData as Record<string, unknown>,
      ipAddress: getClientIp(req),
    });

    const { assignee: patchAssignee, creator: patchCreator, ...patchRest } = task as Record<string, unknown> & { assignee: unknown; creator: unknown; tags?: string[] | null };
    return NextResponse.json({ ...patchRest, tags: patchRest.tags ?? [], assignedUser: patchAssignee, createdByUser: patchCreator });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const { id } = await params;
    const { data: task } = await supabase
      .from("tasks")
      .select("id, title, status")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();
    if (!task) return createErrorResponse("Görev bulunamadı", 404);

    const { error } = await supabase
      .from("tasks")
      .update({
        is_deleted: true,
        status: TaskStatus.cancelled,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task",
      entityId: id,
      action: "task.deleted",
      oldValues: { title: task.title, status: task.status },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
