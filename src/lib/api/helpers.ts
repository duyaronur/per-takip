import { supabase } from "@/lib/db/supabase-admin";
import { CurrentUser, Role } from "@/types";
import { NextRequest } from "next/server";

type ApiContext = {
  user: CurrentUser;
  req: NextRequest;
};

export function createApiResponse<T>(data: T, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function createErrorResponse(message: string, status = 400): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function writeAuditLog(params: {
  actorUserId?: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    await supabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      actor_user_id: params.actorUserId ?? null,
      entity_type: params.entityType,
      entity_id: params.entityId,
      action: params.action,
      old_values: params.oldValues ?? null,
      new_values: params.newValues ?? null,
      ip_address: params.ipAddress ?? null,
      user_agent: params.userAgent ?? null,
    });
  } catch (error) {
    console.error("Audit log write failed:", error);
  }
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: string;
  relatedTaskId?: string;
}): Promise<void> {
  try {
    await supabase.from("notifications").insert({
      id: crypto.randomUUID(),
      user_id: params.userId,
      title: params.title,
      message: params.message,
      type: params.type,
      related_task_id: params.relatedTaskId ?? null,
    });
  } catch (error) {
    console.error("Notification create failed:", error);
  }
}

export async function recordTaskStatusChange(params: {
  taskId: string;
  oldStatus: string | null;
  newStatus: string;
  changedByUserId: string;
  note?: string;
}): Promise<void> {
  await supabase.from("task_status_history").insert({
    id: crypto.randomUUID(),
    task_id: params.taskId,
    old_status: params.oldStatus ?? null,
    new_status: params.newStatus,
    changed_by_user_id: params.changedByUserId,
    note: params.note ?? null,
  });
}

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function requireRole(user: CurrentUser, role: Role): void {
  if (user.role !== role) {
    throw new Error("FORBIDDEN");
  }
}
