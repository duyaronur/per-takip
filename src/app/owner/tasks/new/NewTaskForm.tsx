"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { CalendarDays, Loader2 } from "lucide-react";

const newTaskSchema = z
  .object({
    title: z.string().min(3, "Başlık en az 3 karakter olmalı").max(200),
    description: z.string().max(2000).optional(),
    assigned_to_user_id: z.string().min(1, "Personel seçimi zorunludur"),
    priority: z.enum(["low", "medium", "high", "critical"]),
    start_at: z.string().min(1, "Başlangıç tarihi zorunludur"),
    due_at: z.string().min(1, "Bitiş tarihi zorunludur"),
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
    {
      message: "Bitiş tarihi başlangıç tarihinden sonra olmalıdır",
      path: ["due_at"],
    }
  );

type FormData = z.infer<typeof newTaskSchema>;

interface User {
  id: string;
  full_name: string;
  department: string | null;
  is_active: boolean;
}

export function NewTaskForm() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(newTaskSchema),
    defaultValues: { priority: "medium" },
  });

  const { data: usersData } = useQuery({
    queryKey: ["users", "active"],
    queryFn: async () => {
      const res = await fetch("/api/users?isActive=true&role=employee&pageSize=100");
      if (!res.ok) throw new Error("Kullanıcılar yüklenemedi");
      return res.json();
    },
  });

  const activeUsers: User[] = usersData?.data || [];

  async function onSubmit(data: FormData) {
    try {
      const payload = {
        ...data,
        tags: data.tags
          ? data.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        start_at: new Date(data.start_at).toISOString(),
        due_at: new Date(data.due_at).toISOString(),
      };

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error || "Görev oluşturulamadı");
        return;
      }

      toast.success("Görev başarıyla oluşturuldu!");
      router.push("/owner/tasks");
      router.refresh();
    } catch {
      toast.error("Sunucu hatası");
    }
  }

  const DEPARTMENTS = [
    "Yazılım",
    "Tasarım",
    "Pazarlama",
    "Satış",
    "İnsan Kaynakları",
    "Muhasebe",
    "Operasyon",
    "Yönetim",
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Title */}
        <div className="form-control md:col-span-2">
          <label className="label pb-1">
            <span className="label-text font-medium">
              Görev Başlığı <span className="text-error">*</span>
            </span>
          </label>
          <input
            {...register("title")}
            type="text"
            placeholder="Görev başlığını girin..."
            className={`input input-bordered ${errors.title ? "input-error" : ""}`}
          />
          {errors.title && (
            <label className="label pt-1">
              <span className="label-text-alt text-error">{errors.title.message}</span>
            </label>
          )}
        </div>

        {/* Description */}
        <div className="form-control md:col-span-2">
          <label className="label pb-1">
            <span className="label-text font-medium">Açıklama</span>
          </label>
          <textarea
            {...register("description")}
            rows={4}
            placeholder="Görev açıklaması..."
            className={`textarea textarea-bordered resize-none ${
              errors.description ? "textarea-error" : ""
            }`}
          />
        </div>

        {/* Assignee */}
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">
              Atanan Personel <span className="text-error">*</span>
            </span>
          </label>
          <select
            {...register("assigned_to_user_id")}
            className={`select select-bordered ${
              errors.assigned_to_user_id ? "select-error" : ""
            }`}
          >
            <option value="">Personel seçin...</option>
            {activeUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name}
                {u.department ? ` — ${u.department}` : ""}
              </option>
            ))}
          </select>
          {errors.assigned_to_user_id && (
            <label className="label pt-1">
              <span className="label-text-alt text-error">
                {errors.assigned_to_user_id.message}
              </span>
            </label>
          )}
        </div>

        {/* Priority */}
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">
              Öncelik <span className="text-error">*</span>
            </span>
          </label>
          <select
            {...register("priority")}
            className={`select select-bordered ${errors.priority ? "select-error" : ""}`}
          >
            <option value="low">Düşük</option>
            <option value="medium">Orta</option>
            <option value="high">Yüksek</option>
            <option value="critical">Kritik</option>
          </select>
        </div>

        {/* Start date */}
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">
              Başlangıç Tarihi <span className="text-error">*</span>
            </span>
          </label>
          <input
            {...register("start_at")}
            type="datetime-local"
            className={`input input-bordered ${errors.start_at ? "input-error" : ""}`}
          />
          {errors.start_at && (
            <label className="label pt-1">
              <span className="label-text-alt text-error">{errors.start_at.message}</span>
            </label>
          )}
        </div>

        {/* Due date */}
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">
              Bitiş Tarihi <span className="text-error">*</span>
            </span>
          </label>
          <input
            {...register("due_at")}
            type="datetime-local"
            className={`input input-bordered ${errors.due_at ? "input-error" : ""}`}
          />
          {errors.due_at && (
            <label className="label pt-1">
              <span className="label-text-alt text-error">{errors.due_at.message}</span>
            </label>
          )}
        </div>

        {/* Department */}
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">Departman</span>
          </label>
          <select {...register("department")} className="select select-bordered">
            <option value="">Seçin (opsiyonel)</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">Etiketler</span>
            <span className="label-text-alt text-base-content/40">
              virgülle ayırın
            </span>
          </label>
          <input
            {...register("tags")}
            type="text"
            placeholder="backend, api, urgent..."
            className="input input-bordered"
          />
        </div>

        {/* Extra note */}
        <div className="form-control md:col-span-2">
          <label className="label pb-1">
            <span className="label-text font-medium">Ek Not</span>
          </label>
          <textarea
            {...register("extra_note")}
            rows={3}
            placeholder="Ek notlar (opsiyonel)..."
            className="textarea textarea-bordered resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-2">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => router.back()}
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary gap-2"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CalendarDays className="w-4 h-4" />
          )}
          {isSubmitting ? "Oluşturuluyor..." : "Görev Oluştur"}
        </button>
      </div>
    </form>
  );
}
