"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  Eye,
} from "lucide-react";
import { formatDateTime, formatRelative, cn } from "@/lib/utils";
import { PriorityBadge, TaskStatusBadge } from "@/components/ui";

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
  submitted_completed_at: string | null;
  approved_completed_at: string | null;
  rejection_note: string | null;
  assignedUser: { full_name: string; department: string | null };
  createdByUser: { full_name: string };
}

const TABS = [
  { key: "submitted", label: "Onay Bekleyen", icon: Clock },
  { key: "approved", label: "Onaylananlar", icon: CheckCircle },
  { key: "rejected", label: "Reddedilenler", icon: XCircle },
] as const;

export function CompletedTasksClient() {
  const [activeTab, setActiveTab] = useState<"submitted" | "approved" | "rejected">("submitted");
  const queryClient = useQueryClient();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const approveModalRef = useRef<HTMLDialogElement>(null);
  const rejectModalRef = useRef<HTMLDialogElement>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [approvalNote, setApprovalNote] = useState("");

  const { data, isLoading } = useQuery<{ data: Task[]; total: number }>({
    queryKey: ["completed-tasks", activeTab],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?status=${activeTab}&pageSize=50`);
      if (!res.ok) throw new Error("Görevler yüklenemedi");
      return res.json();
    },
  });

  const tasks = data?.data || [];

  const approveMutation = useMutation({
    mutationFn: async ({ id, note }: { id: string; note?: string }) => {
      const res = await fetch(`/api/tasks/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approval_note: note }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Görev onaylandı!");
      approveModalRef.current?.close();
      setApprovalNote("");
      setSelectedTask(null);
      queryClient.invalidateQueries({ queryKey: ["completed-tasks"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      const res = await fetch(`/api/tasks/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rejection_note: note }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Görev reddedildi");
      rejectModalRef.current?.close();
      setRejectNote("");
      setSelectedTask(null);
      queryClient.invalidateQueries({ queryKey: ["completed-tasks"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      {/* Tabs */}
      <div role="tablist" className="tabs tabs-boxed w-fit">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            className={cn("tab gap-2", activeTab === key && "tab-active")}
            onClick={() => setActiveTab(key)}
          >
            <Icon className="w-4 h-4" />
            {label}
            {data?.total != null && activeTab === key && (
              <span className="badge badge-sm badge-neutral ml-1">{data.total}</span>
            )}
          </button>
        ))}
      </div>

      <div className="card bg-base-100 border border-base-300">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2 text-base-content/40">
              <AlertCircle className="w-8 h-8" />
              <p>Bu kategoride görev yok</p>
            </div>
          ) : (
            <table className="table table-sm">
              <thead>
                <tr>
                  <th>Görev</th>
                  <th>Personel</th>
                  <th>Öncelik</th>
                  <th>
                    {activeTab === "submitted" && "Teslim Tarihi"}
                    {activeTab === "approved" && "Onay Tarihi"}
                    {activeTab === "rejected" && "Durum"}
                  </th>
                  <th className="text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id} className="hover">
                    <td>
                      <p className="font-medium line-clamp-1">{task.title}</p>
                      {task.rejection_note && (
                        <p className="text-xs text-error line-clamp-1 mt-0.5">
                          Red: {task.rejection_note}
                        </p>
                      )}
                    </td>
                    <td>
                      <p className="text-sm">{task.assignedUser.full_name}</p>
                      {task.assignedUser.department && (
                        <p className="text-xs text-base-content/40">{task.assignedUser.department}</p>
                      )}
                    </td>
                    <td><PriorityBadge priority={task.priority} /></td>
                    <td className="text-sm text-base-content/70">
                      {activeTab === "submitted" && task.submitted_completed_at && formatDateTime(task.submitted_completed_at)}
                      {activeTab === "approved" && task.approved_completed_at && formatDateTime(task.approved_completed_at)}
                      {activeTab === "rejected" && <TaskStatusBadge status={task.status} dueAt={task.due_at} />}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/owner/tasks/${task.id}`} className="btn btn-xs btn-ghost">
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        {activeTab === "submitted" && (
                          <>
                            <button
                              className="btn btn-xs btn-success"
                              onClick={() => {
                                setSelectedTask(task);
                                approveModalRef.current?.showModal();
                              }}
                            >
                              Onayla
                            </button>
                            <button
                              className="btn btn-xs btn-error"
                              onClick={() => {
                                setSelectedTask(task);
                                rejectModalRef.current?.showModal();
                              }}
                            >
                              Reddet
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      <dialog ref={approveModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-2">Görevi Onayla</h3>
          <p className="text-sm text-base-content/70 mb-4">
            <strong>{selectedTask?.title}</strong> görevini onaylıyorsunuz.
          </p>
          <div className="form-control">
            <label className="label"><span className="label-text">Onay Notu (opsiyonel)</span></label>
            <textarea
              rows={3}
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              placeholder="Onay yorumu..."
              className="textarea textarea-bordered resize-none"
            />
          </div>
          <div className="modal-action">
            <button
              className="btn btn-ghost"
              onClick={() => { approveModalRef.current?.close(); setSelectedTask(null); setApprovalNote(""); }}
            >
              İptal
            </button>
            <button
              className="btn btn-success"
              disabled={approveMutation.isPending}
              onClick={() => {
                if (selectedTask) {
                  approveMutation.mutate({ id: selectedTask.id, note: approvalNote || undefined });
                }
              }}
            >
              {approveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle className="w-4 h-4 mr-1" />Onayla</>}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>

      {/* Reject Modal */}
      <dialog ref={rejectModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-2">Görevi Reddet</h3>
          <p className="text-sm text-base-content/70 mb-4">
            <strong>{selectedTask?.title}</strong> görevini reddediyorsunuz.
          </p>
          <div className="form-control">
            <label className="label">
              <span className="label-text">Red Gerekçesi <span className="text-error">*</span></span>
            </label>
            <textarea
              rows={4}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Neden reddediyorsunuz? (en az 5 karakter)"
              className="textarea textarea-bordered resize-none"
            />
          </div>
          <div className="modal-action">
            <button
              className="btn btn-ghost"
              onClick={() => { rejectModalRef.current?.close(); setSelectedTask(null); setRejectNote(""); }}
            >
              İptal
            </button>
            <button
              className="btn btn-error"
              disabled={rejectNote.trim().length < 5 || rejectMutation.isPending}
              onClick={() => {
                if (selectedTask) {
                  rejectMutation.mutate({ id: selectedTask.id, note: rejectNote.trim() });
                }
              }}
            >
              {rejectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><XCircle className="w-4 h-4 mr-1" />Reddet</>}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>
    </>
  );
}
