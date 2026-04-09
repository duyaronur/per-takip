"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import { TaskStatusBadge, PriorityBadge } from "@/components/ui/Badges";
import { TableSkeleton, EmptyState } from "@/components/ui";
import { formatDate, isOverdue, buildSearchParams, truncate } from "@/lib/utils";
import { TaskWithRelations, TaskFilters, TaskStatus, Priority } from "@/types";
import { Eye, Edit2, Trash2, Plus, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";

interface TasksResponse {
  data: TaskWithRelations[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function TasksTableClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<TaskFilters>({
    page: 1,
    pageSize: 20,
    sortBy: "created_at",
    sortOrder: "desc",
  });

  const [deleteModal, setDeleteModal] = useState<{ open: boolean; task: TaskWithRelations | null }>({
    open: false,
    task: null,
  });

  const queryString = buildSearchParams(filters);

  const { data, isLoading } = useQuery<TasksResponse>({
    queryKey: ["tasks", "owner", queryString],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?${queryString}`);
      if (!res.ok) throw new Error("Görevler yüklenemedi");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Silinemedi");
    },
    onSuccess: () => {
      toast.success("Görev silindi");
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setDeleteModal({ open: false, task: null });
    },
    onError: () => toast.error("Görev silinirken hata oluştu"),
  });

  const columns: ColumnDef<TaskWithRelations>[] = [
    {
      header: "Başlık",
      accessorKey: "title",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-sm">{truncate(row.original.title, 40)}</p>
          {row.original.description && (
            <p className="text-xs text-base-content/50 mt-0.5">
              {truncate(row.original.description, 50)}
            </p>
          )}
        </div>
      ),
    },
    {
      header: "Personel",
      accessorKey: "assignedUser.full_name",
      cell: ({ row }) => (
        <div>
          <p className="text-sm">{row.original.assignedUser.full_name}</p>
          {row.original.department && (
            <p className="text-xs text-base-content/50">{row.original.department}</p>
          )}
        </div>
      ),
    },
    {
      header: "Öncelik",
      accessorKey: "priority",
      cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
    },
    {
      header: "Durum",
      accessorKey: "status",
      cell: ({ row }) => (
        <TaskStatusBadge
          status={row.original.status}
          overdue={isOverdue(row.original.due_at, row.original.status)}
        />
      ),
    },
    {
      header: "Başlangıç",
      accessorKey: "start_at",
      cell: ({ row }) => (
        <span className="text-sm">{formatDate(row.original.start_at)}</span>
      ),
    },
    {
      header: "Bitiş",
      accessorKey: "due_at",
      cell: ({ row }) => {
        const overdue = isOverdue(row.original.due_at, row.original.status);
        return (
          <span className={`text-sm ${overdue ? "text-error font-medium" : ""}`}>
            {formatDate(row.original.due_at)}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "İşlemler",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link
            href={`/owner/tasks/${row.original.id}`}
            className="btn btn-ghost btn-xs"
            title="Detay"
          >
            <Eye className="w-3.5 h-3.5" />
          </Link>
          <Link
            href={`/owner/tasks/${row.original.id}/edit`}
            className="btn btn-ghost btn-xs"
            title="Düzenle"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={() => setDeleteModal({ open: true, task: row.original })}
            className="btn btn-ghost btn-xs text-error"
            title="Sil"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data: data?.data || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.totalPages || 0,
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-base-content">Yapılacak Görevler</h2>
          <p className="text-sm text-base-content/60">
            {data?.total || 0} görev listeleniyor
          </p>
        </div>
        <Link href="/owner/tasks/new" className="btn btn-primary btn-sm gap-2">
          <Plus className="w-4 h-4" />
          Yeni Görev
        </Link>
      </div>

      {/* Filters */}
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body p-4">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-base-content/40" />
              <input
                type="text"
                placeholder="Görev ara..."
                className="input input-bordered input-sm pl-9 w-full"
                value={filters.search || ""}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))
                }
              />
            </div>

            {/* Status filter */}
            <select
              className="select select-bordered select-sm"
              value={(filters.status as string) || ""}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  status: e.target.value ? (e.target.value as TaskStatus) : undefined,
                  page: 1,
                }))
              }
            >
              <option value="">Tüm Durumlar</option>
              <option value="pending">Bekliyor</option>
              <option value="in_progress">Devam Ediyor</option>
              <option value="submitted">Onay Bekliyor</option>
              <option value="rejected">Reddedildi</option>
              <option value="cancelled">İptal</option>
            </select>

            {/* Priority filter */}
            <select
              className="select select-bordered select-sm"
              value={(filters.priority as string) || ""}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  priority: e.target.value ? (e.target.value as Priority) : undefined,
                  page: 1,
                }))
              }
            >
              <option value="">Tüm Öncelikler</option>
              <option value="critical">Kritik</option>
              <option value="high">Yüksek</option>
              <option value="medium">Orta</option>
              <option value="low">Düşük</option>
            </select>

            {/* Overdue filter */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-error"
                checked={filters.overdue || false}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    overdue: e.target.checked || undefined,
                    page: 1,
                  }))
                }
              />
              <span className="text-sm">Sadece Gecikmiş</span>
            </label>

            {/* Page size */}
            <select
              className="select select-bordered select-sm"
              value={filters.pageSize || 20}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  pageSize: parseInt(e.target.value),
                  page: 1,
                }))
              }
            >
              <option value={10}>10 kayıt</option>
              <option value={20}>20 kayıt</option>
              <option value={50}>50 kayıt</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card bg-base-100 border border-base-300">
        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={5} cols={7} />
          ) : (
            <table className="table table-sm w-full">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-base-300">
                    {hg.headers.map((h) => (
                      <th key={h.id} className="text-xs font-semibold text-base-content/60 uppercase tracking-wide">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="py-16 text-center text-base-content/50">
                      Görev bulunamadı
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="hover:bg-base-200 border-b border-base-200 last:border-0">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-base-300">
            <span className="text-sm text-base-content/60">
              Toplam {data.total} kayıt, sayfa {data.page} / {data.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                className="btn btn-outline btn-sm"
                disabled={filters.page === 1}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
              >
                Önceki
              </button>
              <button
                className="btn btn-outline btn-sm"
                disabled={filters.page === data.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
              >
                Sonraki
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      <Modal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, task: null })}
        title="Görevi Sil"
        size="sm"
      >
        <p className="text-sm text-base-content/70 mb-4">
          <span className="font-medium text-base-content">
            "{deleteModal.task?.title}"
          </span>{" "}
          görevini silmek istediğinizden emin misiniz? Bu işlem geri alınabilir
          (soft delete).
        </p>
        <div className="flex gap-2 justify-end">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setDeleteModal({ open: false, task: null })}
          >
            Vazgeç
          </button>
          <button
            className="btn btn-error btn-sm"
            disabled={deleteMutation.isPending}
            onClick={() => deleteModal.task && deleteMutation.mutate(deleteModal.task.id)}
          >
            {deleteMutation.isPending ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              "Sil"
            )}
          </button>
        </div>
      </Modal>
    </div>
  );
}
