"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useRef } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Edit,
  XCircle,
  CheckCircle,
  AlertCircle,
  User,
  Calendar,
  Clock,
  MessageSquare,
  Loader2,
  Send,
} from "lucide-react";
import { formatDateTime, formatRelative, cn } from "@/lib/utils";
import { TaskStatusBadge, PriorityBadge } from "@/components/ui";
import type { CurrentUser } from "@/types";

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  start_at: string | null;
  due_at: string | null;
  submitted_completed_at: string | null;
  approved_completed_at: string | null;
  rejection_note: string | null;
  tags: string[];
  department: string | null;
  extra_note: string | null;
  assignedUser: { id: string; full_name: string; email: string; department: string | null };
  createdByUser: { id: string; full_name: string };
  statusHistory: {
    id: string;
    from_status: string | null;
    to_status: string;
    changed_by_user: { full_name: string };
    change_note: string | null;
    changed_at: string;
  }[];
  comments: {
    id: string;
    body: string;
    created_at: string;
    user: { id: string; full_name: string };
  }[];
  due_at_computed: string | null;
  is_overdue: boolean;
}

interface Props {
  taskId: string;
  currentUser: CurrentUser;
}

function StatusStep({ label, status, current, done }: { label: string; status: string; current: boolean; done: boolean }) {
  return (
    <div className={cn("flex-1 text-center text-xs", done ? "text-success" : current ? "text-primary font-semibold" : "text-base-content/30")}>
      <div className={cn("w-3 h-3 rounded-full mx-auto mb-1", done ? "bg-success" : current ? "bg-primary" : "bg-base-300")} />
      {label}
    </div>
  );
}

export function TaskDetailClient({ taskId, currentUser }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");
  const rejectModalRef = useRef<HTMLDialogElement>(null);
  const [rejectNote, setRejectNote] = useState("");
  const cancelModalRef = useRef<HTMLDialogElement>(null);

  const { data: task, isLoading, error } = useQuery<Task>({
    queryKey: ["task", taskId],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}`);
      if (!res.ok) throw new Error("Görev yüklenemedi");
      return res.json();
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}/approve`, { method: "POST" });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Görev onaylandı!");
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rejectMutation = useMutation({
    mutationFn: async (note: string) => {
      const res = await fetch(`/api/tasks/${taskId}/reject`, {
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
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Görev iptal edildi");
      cancelModalRef.current?.close();
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const commentMutation = useMutation({
    mutationFn: async (body: string) => {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="alert alert-error">
        <AlertCircle className="w-5 h-5" />
        <span>Görev yüklenemedi.</span>
      </div>
    );
  }

  const canApproveReject = currentUser.role === "owner" && task.status === "submitted";
  const canCancel = currentUser.role === "owner" && !["approved", "cancelled"].includes(task.status);
  const canEdit = currentUser.role === "owner" && !["approved", "cancelled"].includes(task.status);

  const statusOrder = ["pending", "in_progress", "submitted", "approved"];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back + header */}
      <div className="flex items-start gap-3">
        <button onClick={() => router.back()} className="btn btn-ghost btn-sm gap-1 mt-0.5">
          <ArrowLeft className="w-4 h-4" /> Geri
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-base-content">{task.title}</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            <TaskStatusBadge status={task.status} dueAt={task.due_at} />
            <PriorityBadge priority={task.priority} />
            {task.department && (
              <span className="badge badge-ghost text-xs">{task.department}</span>
            )}
            {task.tags.map((tag) => (
              <span key={tag} className="badge badge-outline text-xs">{tag}</span>
            ))}
          </div>
        </div>
        {/* Actions */}
        <div className="flex gap-2">
          {canEdit && (
            <Link href={`/owner/tasks/${taskId}/edit`} className="btn btn-sm btn-ghost gap-1">
              <Edit className="w-4 h-4" /> Düzenle
            </Link>
          )}
          {canApproveReject && (
            <>
              <button
                className="btn btn-sm btn-success gap-1"
                onClick={() => approveMutation.mutate()}
                disabled={approveMutation.isPending}
              >
                {approveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Onayla
              </button>
              <button
                className="btn btn-sm btn-error gap-1"
                onClick={() => rejectModalRef.current?.showModal()}
              >
                <XCircle className="w-4 h-4" /> Reddet
              </button>
            </>
          )}
          {canCancel && (
            <button
              className="btn btn-sm btn-ghost text-error gap-1"
              onClick={() => cancelModalRef.current?.showModal()}
            >
              <XCircle className="w-4 h-4" /> İptal Et
            </button>
          )}
        </div>
      </div>

      {/* Status progress */}
      {task.status !== "cancelled" && task.status !== "rejected" && (
        <div className="card bg-base-100 border border-base-300">
          <div className="card-body py-4">
            <div className="flex items-center gap-0">
              {statusOrder.map((s, i) => {
                const idx = statusOrder.indexOf(task.status);
                return (
                  <div key={s} className="flex items-center flex-1">
                    <StatusStep
                      label={s === "pending" ? "Beklemede" : s === "in_progress" ? "Devam Ediyor" : s === "submitted" ? "Teslim Edildi" : "Onaylandı"}
                      status={s}
                      current={task.status === s}
                      done={i < idx}
                    />
                    {i < statusOrder.length - 1 && (
                      <div className={cn("h-px flex-none w-6", i < idx ? "bg-success" : "bg-base-300")} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Rejection note */}
      {task.status === "rejected" && task.rejection_note && (
        <div className="alert alert-error">
          <XCircle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold">Red Gerekçesi</p>
            <p className="text-sm">{task.rejection_note}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main */}
        <div className="md:col-span-2 space-y-6">
          {/* Description */}
          {task.description && (
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body">
                <h3 className="font-semibold text-base-content mb-2">Açıklama</h3>
                <p className="text-sm text-base-content/80 whitespace-pre-wrap">{task.description}</p>
              </div>
            </div>
          )}

          {task.extra_note && (
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body">
                <h3 className="font-semibold text-base-content mb-2">Ek Not</h3>
                <p className="text-sm text-base-content/70 whitespace-pre-wrap">{task.extra_note}</p>
              </div>
            </div>
          )}

          {/* Status history */}
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body">
              <h3 className="font-semibold text-base-content mb-4">Durum Geçmişi</h3>
              {task.statusHistory.length === 0 ? (
                <p className="text-sm text-base-content/50">Henüz durum değişikliği yok.</p>
              ) : (
                <ol className="relative border-l border-base-300 ml-2 space-y-4">
                  {task.statusHistory.map((h) => (
                    <li key={h.id} className="ml-4">
                      <div className="absolute w-2.5 h-2.5 bg-primary rounded-full -left-[5px] mt-1" />
                      <div>
                        <p className="text-sm font-medium">
                          {h.from_status ? `${h.from_status} → ` : ""}{h.to_status}
                        </p>
                        <p className="text-xs text-base-content/50">
                          {h.changed_by_user.full_name} · {formatRelative(h.changed_at)}
                        </p>
                        {h.change_note && (
                          <p className="text-xs text-base-content/70 mt-0.5 italic">"{h.change_note}"</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          {/* Comments */}
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body">
              <h3 className="font-semibold text-base-content mb-4 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Yorumlar ({task.comments.length})
              </h3>
              <div className="space-y-3 mb-4">
                {task.comments.length === 0 && (
                  <p className="text-sm text-base-content/50">Henüz yorum yok.</p>
                )}
                {task.comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="avatar placeholder shrink-0">
                      <div className="bg-neutral text-neutral-content rounded-full w-8 h-8">
                        <span className="text-xs">{c.user.full_name.charAt(0).toUpperCase()}</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium">{c.user.full_name}</span>
                        <span className="text-xs text-base-content/40">{formatRelative(c.created_at)}</span>
                      </div>
                      <p className="text-sm text-base-content/80 mt-0.5 whitespace-pre-wrap">{c.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              {/* Add comment */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Yorum ekleyin..."
                  className="input input-bordered input-sm flex-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && comment.trim()) {
                      commentMutation.mutate(comment.trim());
                    }
                  }}
                />
                <button
                  className="btn btn-sm btn-primary"
                  disabled={!comment.trim() || commentMutation.isPending}
                  onClick={() => commentMutation.mutate(comment.trim())}
                >
                  {commentMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body gap-4">
              <h3 className="font-semibold text-base-content">Görev Bilgileri</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 text-base-content/40 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-base-content/40 mb-0.5">Atanan Personel</p>
                    <p className="font-medium">{task.assignedUser.full_name}</p>
                    {task.assignedUser.department && (
                      <p className="text-xs text-base-content/50">{task.assignedUser.department}</p>
                    )}
                  </div>
                </div>

                {task.start_at && (
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-base-content/40 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Başlangıç</p>
                      <p>{formatDateTime(task.start_at)}</p>
                    </div>
                  </div>
                )}

                {task.due_at && (
                  <div className="flex items-start gap-2">
                    <Clock className={cn("w-4 h-4 mt-0.5 shrink-0", task.is_overdue ? "text-error" : "text-base-content/40")} />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Son Tarih</p>
                      <p className={task.is_overdue ? "text-error font-medium" : ""}>{formatDateTime(task.due_at)}</p>
                      {task.is_overdue && <p className="text-xs text-error">Gecikmiş!</p>}
                    </div>
                  </div>
                )}

                {task.submitted_completed_at && (
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-info mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Teslim Tarihi</p>
                      <p>{formatDateTime(task.submitted_completed_at)}</p>
                    </div>
                  </div>
                )}

                {task.approved_completed_at && (
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-success mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Onay Tarihi</p>
                      <p>{formatDateTime(task.approved_completed_at)}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 text-base-content/40 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-base-content/40 mb-0.5">Oluşturan</p>
                    <p>{task.createdByUser.full_name}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      <dialog ref={rejectModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Görevi Reddet</h3>
          <div className="form-control">
            <label className="label"><span className="label-text">Red Gerekçesi <span className="text-error">*</span></span></label>
            <textarea
              rows={4}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Neden reddediyorsunuz? (en az 5 karakter)"
              className="textarea textarea-bordered resize-none"
            />
          </div>
          <div className="modal-action">
            <button className="btn btn-ghost" onClick={() => rejectModalRef.current?.close()}>İptal</button>
            <button
              className="btn btn-error"
              disabled={rejectNote.trim().length < 5 || rejectMutation.isPending}
              onClick={() => rejectMutation.mutate(rejectNote.trim())}
            >
              {rejectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Reddet"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>

      {/* Cancel Modal */}
      <dialog ref={cancelModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-2">Görevi İptal Et</h3>
          <p className="text-base-content/70">Bu görevi iptal etmek istediğinize emin misiniz?</p>
          <div className="modal-action">
            <button className="btn btn-ghost" onClick={() => cancelModalRef.current?.close()}>Hayır</button>
            <button
              className="btn btn-error"
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              {cancelMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "İptal Et"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>
    </div>
  );
}
