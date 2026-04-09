"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import {
  Search,
  List,
  LayoutGrid,
  Loader2,
  AlertCircle,
  Clock,
  Calendar,
  Eye,
  ArrowRight,
} from "lucide-react";
import { formatDateTime, formatRelative, isOverdue, cn } from "@/lib/utils";
import { TaskStatusBadge, PriorityBadge } from "@/components/ui";

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_at: string | null;
  start_at: string | null;
  submitted_completed_at: string | null;
  tags: string[];
  department: string | null;
  is_overdue: boolean;
}

type ViewMode = "card" | "table";

export function EmployeeTasksClient({ userId }: { userId: string }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [overdueFilter, setOverdueFilter] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("card");

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (statusFilter) params.set("status", statusFilter);
  if (overdueFilter) params.set("overdue", "true");
  params.set("pageSize", "50");

  const { data, isLoading } = useQuery<{ data: Task[]; total: number }>({
    queryKey: ["employee-tasks", search, statusFilter, overdueFilter],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?${params.toString()}`);
      if (!res.ok) throw new Error("Görevler yüklenemedi");
      return res.json();
    },
  });

  const tasks = data?.data || [];

  return (
    <>
      {/* Filters + view toggle */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="input input-bordered flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-base-content/40" />
          <input
            type="text"
            placeholder="Görev ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="grow bg-transparent outline-none text-sm"
          />
        </div>
        <select
          className="select select-bordered select-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Tüm Durumlar</option>
          <option value="pending">Beklemede</option>
          <option value="in_progress">Devam Ediyor</option>
          <option value="submitted">Teslim Edildi</option>
          <option value="approved">Onaylandı</option>
          <option value="rejected">Reddedildi</option>
        </select>
        <label className="label cursor-pointer gap-2">
          <input
            type="checkbox"
            className="checkbox checkbox-sm checkbox-error"
            checked={overdueFilter}
            onChange={(e) => setOverdueFilter(e.target.checked)}
          />
          <span className="label-text text-sm">Gecikmiş</span>
        </label>
        <div className="join">
          <button
            className={cn("join-item btn btn-sm", viewMode === "card" && "btn-active")}
            onClick={() => setViewMode("card")}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            className={cn("join-item btn btn-sm", viewMode === "table" && "btn-active")}
            onClick={() => setViewMode("table")}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 gap-2 text-base-content/40">
          <AlertCircle className="w-8 h-8" />
          <p>Görev bulunamadı</p>
        </div>
      ) : viewMode === "card" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tasks.map((task) => {
            const overdue = isOverdue(task.due_at, task.status);
            return (
              <Link
                key={task.id}
                href={`/employee/tasks/${task.id}`}
                className={cn(
                  "card bg-base-100 border border-base-300 hover:shadow-md transition-shadow group",
                  overdue && "border-error/50"
                )}
              >
                <div className="card-body p-4 gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base-content line-clamp-2 flex-1">{task.title}</h3>
                    <ArrowRight className="w-4 h-4 text-base-content/30 mt-0.5 shrink-0 group-hover:text-primary transition-colors" />
                  </div>
                  {task.description && (
                    <p className="text-sm text-base-content/60 line-clamp-2">{task.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <TaskStatusBadge status={task.status} dueAt={task.due_at} />
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <div className="space-y-1">
                    {task.due_at && (
                      <div className={cn("flex items-center gap-1.5 text-xs", overdue ? "text-error" : "text-base-content/50")}>
                        <Clock className="w-3.5 h-3.5" />
                        {overdue ? "Gecikmiş: " : "Son tarih: "}
                        {formatDateTime(task.due_at)}
                      </div>
                    )}
                  </div>
                  {task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {task.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="badge badge-ghost badge-xs">{tag}</span>
                      ))}
                      {task.tags.length > 3 && <span className="badge badge-ghost badge-xs">+{task.tags.length - 3}</span>}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card bg-base-100 border border-base-300">
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Görev</th>
                  <th>Durum</th>
                  <th>Öncelik</th>
                  <th>Son Tarih</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const overdue = isOverdue(task.due_at, task.status);
                  return (
                    <tr key={task.id} className={cn("hover", overdue && "bg-error/5")}>
                      <td>
                        <p className="font-medium line-clamp-1">{task.title}</p>
                        {task.department && <p className="text-xs text-base-content/40">{task.department}</p>}
                      </td>
                      <td><TaskStatusBadge status={task.status} dueAt={task.due_at} /></td>
                      <td><PriorityBadge priority={task.priority} /></td>
                      <td className={cn("text-sm", overdue ? "text-error font-medium" : "text-base-content/60")}>
                        {task.due_at ? formatDateTime(task.due_at) : "—"}
                      </td>
                      <td>
                        <Link href={`/employee/tasks/${task.id}`} className="btn btn-xs btn-ghost">
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
