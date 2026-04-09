"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Loader2, Save } from "lucide-react";

const editTaskSchema = z
  .object({
    title: z.string().min(3, "En az 3 karakter").max(200),
    description: z.string().max(2000).optional(),
    assigned_to_user_id: z.string().min(1, "Zorunlu"),
    priority: z.enum(["low", "medium", "high", "critical"]),
    status: z.enum(["pending", "in_progress", "submitted", "approved", "rejected", "cancelled"]),
    start_at: z.string().optional(),
    due_at: z.string().optional(),
    department: z.string().max(100).optional(),
    extra_note: z.string().max(1000).optional(),
    tags: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.start_at && data.due_at) {
        return new Date(data.due_at) > new Date(data.start_at);
      }
      return true;
    },
    { message: "Bitiş tarihi başlangıç tarihinden sonra olmalı", path: ["due_at"] }
  );

type FormData = z.infer<typeof editTaskSchema>;

function toDatetimeLocal(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 16);
}

const DEPARTMENTS = ["Yazılım", "Tasarım", "Pazarlama", "Satış", "İnsan Kaynakları", "Muhasebe", "Operasyon", "Yönetim"];

export function EditTaskForm({ taskId }: { taskId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: taskData, isLoading: taskLoading } = useQuery({
    queryKey: ["task", taskId],
    queryFn: async () => {
      const res = await fetch(`/api/tasks/${taskId}`);
      if (!res.ok) throw new Error("Görev yüklenemedi");
      return res.json();
    },
  });

  const { data: usersData } = useQuery({
    queryKey: ["users", "active"],
    queryFn: async () => {
      const res = await fetch("/api/users?isActive=true&role=employee&pageSize=100");
      if (!res.ok) throw new Error("Kullanıcılar yüklenemedi");
      return res.json();
    },
  });

  const task = taskData;
  const activeUsers = usersData?.data || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(editTaskSchema) });

  useEffect(() => {
    if (task) {
      reset({
        title: task.title,
        description: task.description || "",
        assigned_to_user_id: task.assignedUser?.id || "",
        priority: task.priority,
        status: task.status,
        start_at: toDatetimeLocal(task.start_at),
        due_at: toDatetimeLocal(task.due_at),
        department: task.department || "",
        extra_note: task.extra_note || "",
        tags: Array.isArray(task.tags) ? task.tags.join(", ") : "",
      });
    }
  }, [task, reset]);

  async function onSubmit(data: FormData) {
    const payload = {
      ...data,
      tags: data.tags ? data.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      start_at: data.start_at ? new Date(data.start_at).toISOString() : undefined,
      due_at: data.due_at ? new Date(data.due_at).toISOString() : undefined,
    };

    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok) { toast.error(json.error || "Güncellenemedi"); return; }

    toast.success("Görev güncellendi!");
    queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    router.push(`/owner/tasks/${taskId}`);
  }

  if (taskLoading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="form-control md:col-span-2">
          <label className="label pb-1"><span className="label-text font-medium">Başlık <span className="text-error">*</span></span></label>
          <input {...register("title")} type="text" className={`input input-bordered ${errors.title ? "input-error" : ""}`} />
          {errors.title && <label className="label pt-1"><span className="label-text-alt text-error">{errors.title.message}</span></label>}
        </div>

        <div className="form-control md:col-span-2">
          <label className="label pb-1"><span className="label-text font-medium">Açıklama</span></label>
          <textarea {...register("description")} rows={4} className="textarea textarea-bordered resize-none" />
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Atanan Personel <span className="text-error">*</span></span></label>
          <select {...register("assigned_to_user_id")} className={`select select-bordered ${errors.assigned_to_user_id ? "select-error" : ""}`}>
            <option value="">Seçin...</option>
            {activeUsers.map((u: { id: string; full_name: string; department: string | null }) => (
              <option key={u.id} value={u.id}>{u.full_name}{u.department ? ` — ${u.department}` : ""}</option>
            ))}
          </select>
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Öncelik</span></label>
          <select {...register("priority")} className="select select-bordered">
            <option value="low">Düşük</option>
            <option value="medium">Orta</option>
            <option value="high">Yüksek</option>
            <option value="critical">Kritik</option>
          </select>
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Durum</span></label>
          <select {...register("status")} className="select select-bordered">
            <option value="pending">Beklemede</option>
            <option value="in_progress">Devam Ediyor</option>
            <option value="submitted">Teslim Edildi</option>
            <option value="approved">Onaylandı</option>
            <option value="rejected">Reddedildi</option>
            <option value="cancelled">İptal</option>
          </select>
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Departman</span></label>
          <select {...register("department")} className="select select-bordered">
            <option value="">Seçin (opsiyonel)</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Başlangıç Tarihi</span></label>
          <input {...register("start_at")} type="datetime-local" className="input input-bordered" />
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Bitiş Tarihi</span></label>
          <input {...register("due_at")} type="datetime-local" className={`input input-bordered ${errors.due_at ? "input-error" : ""}`} />
          {errors.due_at && <label className="label pt-1"><span className="label-text-alt text-error">{errors.due_at.message}</span></label>}
        </div>

        <div className="form-control">
          <label className="label pb-1"><span className="label-text font-medium">Etiketler</span><span className="label-text-alt text-base-content/40">virgülle</span></label>
          <input {...register("tags")} type="text" className="input input-bordered" />
        </div>

        <div className="form-control md:col-span-2">
          <label className="label pb-1"><span className="label-text font-medium">Ek Not</span></label>
          <textarea {...register("extra_note")} rows={3} className="textarea textarea-bordered resize-none" />
        </div>
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <button type="button" className="btn btn-ghost gap-1" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4" /> Geri
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary gap-2">
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSubmitting ? "Kaydediliyor..." : "Kaydet"}
        </button>
      </div>
    </form>
  );
}
