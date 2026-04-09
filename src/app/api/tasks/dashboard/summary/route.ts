import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createErrorResponse } from "@/lib/api/helpers";
import {
  startOfWeek,
  endOfWeek,
  subWeeks,
  format,
  startOfDay,
  endOfDay,
} from "date-fns";
import { tr } from "date-fns/locale";

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const thisWeekStart = startOfWeek(now, { locale: tr });
    const thisWeekEnd = endOfWeek(now, { locale: tr });

    const [
      { count: totalOpenTasks },
      { count: pendingApprovalTasks },
      { count: overdueTasks },
      { count: criticalTasks },
      { count: todayStartingTasks },
      { count: thisWeekDueTasks },
      { count: totalCompletedTasks },
      { data: allActiveTasks },
      tasksByStatus,
      tasksByPriority,
      { data: recentActivities },
    ] = await Promise.all([
      // Total open tasks (not approved/cancelled/deleted)
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false)
        .not("status", "in", "(approved,cancelled)"),
      // Pending approval
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false).eq("status", "submitted"),
      // Overdue
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false)
        .lt("due_at", now.toISOString())
        .not("status", "in", "(approved,cancelled)"),
      // Critical priority open tasks
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false).eq("priority", "critical")
        .not("status", "in", "(approved,cancelled)"),
      // Starting today
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false)
        .gte("start_at", todayStart.toISOString())
        .lte("start_at", todayEnd.toISOString()),
      // Due this week
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false)
        .gte("due_at", thisWeekStart.toISOString())
        .lte("due_at", thisWeekEnd.toISOString())
        .not("status", "in", "(approved,cancelled)"),
      // Total completed (approved)
      supabase.from("tasks").select("*", { count: "exact", head: true })
        .eq("is_deleted", false).eq("status", "approved"),
      // All active tasks for employee distribution
      supabase.from("tasks")
        .select("id, assigned_to_user_id, assignee:users!assigned_to_user_id(id, full_name, department)")
        .eq("is_deleted", false)
        .not("status", "in", "(approved,cancelled)"),
      // Count by status
      Promise.all(
        ["pending", "in_progress", "submitted", "approved", "rejected", "cancelled"].map(async (status) => {
          const { count } = await supabase.from("tasks")
            .select("*", { count: "exact", head: true })
            .eq("is_deleted", false).eq("status", status);
          return { status, count: count ?? 0 };
        })
      ),
      // Count by priority (open tasks)
      Promise.all(
        ["low", "medium", "high", "critical"].map(async (priority) => {
          const { count } = await supabase.from("tasks")
            .select("*", { count: "exact", head: true })
            .eq("is_deleted", false).eq("priority", priority)
            .not("status", "in", "(approved,cancelled)");
          return { priority, count: count ?? 0 };
        })
      ),
      // Recent audit logs
      supabase.from("audit_logs")
        .select("*, actor:users!actor_user_id(id, full_name, role)")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    // Employee task distribution
    const employeeMap = new Map<
      string,
      { employee: { id: string; full_name: string; department: string | null }; count: number }
    >();
    for (const task of allActiveTasks ?? []) {
      const assignee = task.assignee as { id: string; full_name: string; department: string | null } | null;
      if (!assignee) continue;
      const key = assignee.id;
      if (!employeeMap.has(key)) {
        employeeMap.set(key, { employee: assignee, count: 0 });
      }
      employeeMap.get(key)!.count++;
    }

    // Weekly completed trend (last 7 weeks)
    const weeklyTrend = await Promise.all(
      Array.from({ length: 7 }, (_, i) => 6 - i).map(async (i) => {
        const weekStart = startOfWeek(subWeeks(now, i), { locale: tr });
        const weekEnd = endOfWeek(subWeeks(now, i), { locale: tr });
        const { count } = await supabase.from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("status", "approved")
          .gte("approved_completed_at", weekStart.toISOString())
          .lte("approved_completed_at", weekEnd.toISOString());
        return {
          date: format(weekStart, "dd MMM", { locale: tr }),
          count: count ?? 0,
        };
      })
    );

    return NextResponse.json({
      totalOpenTasks: totalOpenTasks ?? 0,
      pendingApprovalTasks: pendingApprovalTasks ?? 0,
      overdueTasks: overdueTasks ?? 0,
      criticalTasks: criticalTasks ?? 0,
      todayStartingTasks: todayStartingTasks ?? 0,
      thisWeekDueTasks: thisWeekDueTasks ?? 0,
      totalCompletedTasks: totalCompletedTasks ?? 0,
      tasksByStatus,
      tasksByPriority,
      tasksByEmployee: Array.from(employeeMap.values()),
      weeklyCompletedTrend: weeklyTrend,
      recentActivities: recentActivities ?? [],
    });
  } catch (error) {
    console.error("GET /api/tasks/dashboard/summary error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
