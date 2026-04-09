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

import { TaskStatus, Priority } from "@/types";

const createTaskSchema = z.object({
  title: z.string().min(3, "Başlık en az 3 karakter olmalı").max(200),
  description: z.string().max(2000).optional().nullable(),
  assigned_to_user_id: z.string().uuid("Geçerli bir kullanıcı seçin"),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  start_at: z.string().datetime(),
  due_at: z.string().datetime(),
  department: z.string().max(100).optional().nullable(),
  tags: z.array(z.string()).default([]),
  extra_note: z.string().max(1000).optional().nullable(),
  attachment_url: z.string().url().optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20")));
    const search = searchParams.get("search");
    const status = searchParams.getAll("status") as TaskStatus[];
    const priority = searchParams.getAll("priority") as Priority[];
    const assignedTo = searchParams.get("assignedTo");
    const department = searchParams.get("department");
    const overdue = searchParams.get("overdue");
    const startDateFrom = searchParams.get("startDateFrom");
    const startDateTo = searchParams.get("startDateTo");
    const dueDateFrom = searchParams.get("dueDateFrom");
    const dueDateTo = searchParams.get("dueDateTo");
    const sortBy = searchParams.get("sortBy") || "created_at";
    const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

    const allowedSortFields = [
      "created_at",
      "updated_at",
      "due_at",
      "start_at",
      "priority",
      "status",
      "title",
    ];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : "created_at";

    const userCols = "id, full_name, email, department, role";
    const selectStr = `*, assignee:users!assigned_to_user_id(${userCols}), creator:users!created_by_user_id(${userCols}), comments:task_comments(count)`;

    // Build base query
    const buildQuery = (q: ReturnType<typeof supabase.from>) => {
      let query = q.eq("is_deleted", false);
      if (currentUser.role === "employee") {
        query = query.eq("assigned_to_user_id", currentUser.id);
      } else if (assignedTo) {
        query = query.eq("assigned_to_user_id", assignedTo);
      }
      if (status.length > 0) query = query.in("status", status);
      if (priority.length > 0) query = query.in("priority", priority);
      if (department) query = query.eq("department", department);
      if (overdue === "true") {
        query = query.lt("due_at", new Date().toISOString());
        query = query.not("status", "in", "(approved,cancelled)");
      }
      if (startDateFrom) query = query.gte("start_at", new Date(startDateFrom).toISOString());
      if (startDateTo) query = query.lte("start_at", new Date(startDateTo).toISOString());
      if (dueDateFrom) query = query.gte("due_at", new Date(dueDateFrom).toISOString());
      if (dueDateTo && overdue !== "true") query = query.lte("due_at", new Date(dueDateTo).toISOString());
      if (search) {
        query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
      }
      return query;
    };

    const countQuery = buildQuery(supabase.from("tasks").select("*", { count: "exact", head: true }));
    const { count: total } = await countQuery;

    const dataQuery = buildQuery(supabase.from("tasks").select(selectStr))
      .order(safeSortBy, { ascending: sortOrder === "asc" })
      .range((page - 1) * pageSize, page * pageSize - 1);
    const { data: tasks, error } = await dataQuery;

    if (error) throw error;

    // Map comment count to _count shape, rename assignee/creator to match client
    const tasksWithCount = (tasks ?? []).map((t: Record<string, unknown>) => {
      const { assignee, creator, comments, ...rest } = t as Record<string, unknown> & { assignee: unknown; creator: unknown; comments: Array<{count: number}> };
      return {
        ...rest,
        assignedUser: assignee,
        createdByUser: creator,
        _count: { comments: comments?.[0]?.count ?? 0 },
      };
    });

    return NextResponse.json({
      data: tasksWithCount,
      total: total ?? 0,
      page,
      pageSize,
      totalPages: Math.ceil((total ?? 0) / pageSize),
    });
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz form verisi",
        400
      );
    }

    const data = parsed.data;

    // Tarih doğrulaması
    if (new Date(data.due_at) <= new Date(data.start_at)) {
      return createErrorResponse("Bitiş tarihi başlangıç tarihinden sonra olmalıdır", 400);
    }

    // Assignee kontrolü
    const { data: assignee } = await supabase
      .from("users")
      .select("id, full_name, is_active")
      .eq("id", data.assigned_to_user_id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!assignee) return createErrorResponse("Kullanıcı bulunamadı", 404);
    if (!assignee.is_active) {
      return createErrorResponse("Pasif kullanıcıya görev atanamaz", 400);
    }

    const userCols = "id, full_name, email, department, role";
    const { data: task, error: taskError } = await supabase
      .from("tasks")
      .insert({
        id: crypto.randomUUID(),
        title: data.title,
        description: data.description || null,
        assigned_to_user_id: data.assigned_to_user_id,
        created_by_user_id: currentUser.id,
        priority: data.priority,
        status: "pending",
        start_at: new Date(data.start_at).toISOString(),
        due_at: new Date(data.due_at).toISOString(),
        department: data.department || null,
        tags: data.tags,
        extra_note: data.extra_note || null,
        attachment_url: data.attachment_url || null,
      })
      .select(`*, assignee:users!assigned_to_user_id(${userCols}), creator:users!created_by_user_id(${userCols})`)
      .single();

    if (taskError) throw taskError;

    await recordTaskStatusChange({
      taskId: task.id,
      oldStatus: null,
      newStatus: "pending",
      changedByUserId: currentUser.id,
      note: "Görev oluşturuldu",
    });

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "task",
      entityId: task.id,
      action: "task.created",
      newValues: {
        title: task.title,
        priority: task.priority,
        assignee: assignee.full_name,
      },
      ipAddress: getClientIp(req),
    });

    await createNotification({
      userId: assignee.id,
      title: "Yeni görev atandı",
      message: `"${task.title}" görevi size atandı.`,
      type: "task_assigned",
      relatedTaskId: task.id,
    });

    const { assignee: taskAssignee, creator: taskCreator, ...taskRest } = task as Record<string, unknown> & { assignee: unknown; creator: unknown };
    return NextResponse.json({ ...taskRest, assignedUser: taskAssignee, createdByUser: taskCreator }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
