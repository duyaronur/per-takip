"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  MessageSquare,
  Loader2,
  AlertCircle,
  Send,
  XCircle,
  User,
  Calendar,
} from "lucide-react";
import { formatDateTime, formatRelative, isOverdue, cn } from "@/lib/utils";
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
  assignedUser: { full_name: string };
  createdByUser: { full_name: string };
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
  is_overdue: boolean;
}

interface Props {
  taskId: string;
  currentUser: CurrentUser;
}

export function EmployeeTaskDetailClient({ taskId, currentUser }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const submitModalRef = useRef<HTMLDialogElement>(null);
  const [completedAt, setCompletedAt] = useState("");
  const [comment, setComment] = useState("");

  const { data: task, isLoading, error } = useQuery<Task>({
    queryKey: ["task", taskId],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}`);
      if (!res.ok) throw new Error("Görev yüklenemedi");
      return res.json();
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (completed_at: string) => {
      const res = await fetch(`/api/tasks/${taskId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed_at: new Date(completed_at).toISOString() }),
      });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error); }
    },
    onSuccess: () => {
      toast.success("Görev teslim edildi, onay bekleniyor!");
      submitModalRef.current?.close();
      setCompletedAt("");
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
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (error || !task) {
    return <div className="alert alert-error"><AlertCircle className="w-5 h-5" /><span>Görev yüklenemedi.</span></div>;
  }

  const overdue = isOverdue(task.due_at, task.status);
  const canSubmit = ["pending", "in_progress", "rejected"].includes(task.status);

  const defaultCompletedAt = () => new Date().toISOString().slice(0, 16);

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
            {task.department && <span className="badge badge-ghost text-xs">{task.department}</span>}
          </div>
        </div>
        {canSubmit && (
          <button
            className="btn btn-success btn-sm gap-2 shrink-0"
            onClick={() => { setCompletedAt(defaultCompletedAt()); submitModalRef.current?.showModal(); }}
          >
            <CheckCircle className="w-4 h-4" /> Tamamlandı
          </button>
        )}
      </div>

      {/* Rejection warning */}
      {task.status === "rejected" && task.rejection_note && (
        <div className="alert alert-error">
          <XCircle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold">Görev Reddedildi</p>
            <p className="text-sm">{task.rejection_note}</p>
            <p className="text-xs mt-1 opacity-70">Düzelttikten sonra tekrar teslim edebilirsiniz.</p>
          </div>
        </div>
      )}

      {/* Overdue warning */}
      {overdue && (
        <div className="alert alert-warning">
          <Clock className="w-5 h-5" />
          <span>Bu görev gecikmiş! Son tarih: {formatDateTime(task.due_at!)}</span>
        </div>
      )}

      {/* Approved success */}
      {task.status === "approved" && (
        <div className="alert alert-success">
          <CheckCircle className="w-5 h-5" />
          <span>Görev onaylandı!{task.approved_completed_at ? ` (${formatDateTime(task.approved_completed_at)})` : ""}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {task.description && (
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body">
                <h3 className="font-semibold mb-2">Açıklama</h3>
                <p className="text-sm text-base-content/80 whitespace-pre-wrap">{task.description}</p>
              </div>
            </div>
          )}

          {task.extra_note && (
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body">
                <h3 className="font-semibold mb-2">Ek Not</h3>
                <p className="text-sm text-base-content/70 whitespace-pre-wrap">{task.extra_note}</p>
              </div>
            </div>
          )}

          {/* Status history */}
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body">
              <h3 className="font-semibold mb-4">Durum Geçmişi</h3>
              {task.statusHistory.length === 0 ? (
                <p className="text-sm text-base-content/50">Henüz durum değişikliği yok.</p>
              ) : (
                <ol className="relative border-l border-base-300 ml-2 space-y-4">
                  {task.statusHistory.map((h) => (
                    <li key={h.id} className="ml-4">
                      <div className="absolute w-2.5 h-2.5 bg-primary rounded-full -left-[5px] mt-1" />
                      <p className="text-sm font-medium">
                        {h.from_status ? `${h.from_status} → ` : ""}{h.to_status}
                      </p>
                      <p className="text-xs text-base-content/50">
                        {h.changed_by_user.full_name} · {formatRelative(h.changed_at)}
                      </p>
                      {h.change_note && <p className="text-xs text-base-content/70 mt-0.5 italic">"{h.change_note}"</p>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          {/* Comments */}
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Yorumlar ({task.comments.length})
              </h3>
              <div className="space-y-3 mb-4">
                {task.comments.length === 0 && <p className="text-sm text-base-content/50">Henüz yorum yok.</p>}
                {task.comments.map((c) => (
                  <div key={c.id} className="flex gap-3">
                    <div className="avatar placeholder shrink-0">
                      <div className={cn("rounded-full w-8", c.user.id === currentUser.id ? "bg-primary text-primary-content" : "bg-neutral text-neutral-content")}>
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
              <div className="flex gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Yorum ekleyin..."
                  className="input input-bordered input-sm flex-1"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && comment.trim()) commentMutation.mutate(comment.trim());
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

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card bg-base-100 border border-base-300">
            <div className="card-body gap-4">
              <h3 className="font-semibold">Görev Bilgileri</h3>
              <div className="space-y-3 text-sm">
                {task.start_at && (
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-base-content/40 mt-0.5" />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Başlangıç</p>
                      <p>{formatDateTime(task.start_at)}</p>
                    </div>
                  </div>
                )}
                {task.due_at && (
                  <div className="flex items-start gap-2">
                    <Clock className={cn("w-4 h-4 mt-0.5", overdue ? "text-error" : "text-base-content/40")} />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Son Tarih</p>
                      <p className={overdue ? "text-error font-medium" : ""}>{formatDateTime(task.due_at)}</p>
                    </div>
                  </div>
                )}
                {task.submitted_completed_at && (
                  <div className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-info mt-0.5" />
                    <div>
                      <p className="text-xs text-base-content/40 mb-0.5">Teslim Tarihi</p>
                      <p>{formatDateTime(task.submitted_completed_at)}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 text-base-content/40 mt-0.5" />
                  <div>
                    <p className="text-xs text-base-content/40 mb-0.5">Oluşturan</p>
                    <p>{task.createdByUser.full_name}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {task.tags.length > 0 && (
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body">
                <h3 className="font-semibold mb-2 text-sm">Etiketler</h3>
                <div className="flex flex-wrap gap-1.5">
                  {task.tags.map((tag) => <span key={tag} className="badge badge-ghost badge-sm">{tag}</span>)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Submit Modal */}
      <dialog ref={submitModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-2">Görevi Tamamlandı Olarak İşaretle</h3>
          <p className="text-sm text-base-content/70 mb-4">
            Görevi tamamladığınız tarih ve saati girin.
          </p>
          <div className="form-control">
            <label className="label pb-1"><span className="label-text">Tamamlama Tarihi <span className="text-error">*</span></span></label>
            <input
              type="datetime-local"
              value={completedAt}
              onChange={(e) => setCompletedAt(e.target.value)}
              className="input input-bordered"
            />
          </div>
          <div className="modal-action">
            <button className="btn btn-ghost" onClick={() => submitModalRef.current?.close()}>İptal</button>
            <button
              className="btn btn-success gap-2"
              disabled={!completedAt || submitMutation.isPending}
              onClick={() => submitMutation.mutate(completedAt)}
            >
              {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Teslim Et
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>kapat</button></form>
      </dialog>
    </div>
  );
}
