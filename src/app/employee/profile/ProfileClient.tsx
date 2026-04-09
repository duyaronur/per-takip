"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import toast from "react-hot-toast";
import { Loader2, User, Mail, Building, Shield, KeyRound, Eye, EyeOff } from "lucide-react";
import type { CurrentUser } from "@/types";

const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Mevcut şifre zorunludur"),
    new_password: z.string().min(6, "Yeni şifre en az 6 karakter olmalı"),
    confirm_password: z.string().min(1, "Şifre tekrarı zorunludur"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Şifreler eşleşmiyor",
    path: ["confirm_password"],
  });

type PasswordFormData = z.infer<typeof changePasswordSchema>;

export function ProfileClient({ user }: { user: CurrentUser }) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormData>({ resolver: zodResolver(changePasswordSchema) });

  async function onSubmit(data: PasswordFormData) {
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        current_password: data.current_password,
        new_password: data.new_password,
      }),
    });

    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Şifre değiştirilemedi");
      return;
    }

    toast.success("Şifre başarıyla değiştirildi!");
    reset();
  }

  return (
    <div className="space-y-6">
      {/* Profile Info Card */}
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body">
          <h3 className="font-semibold text-lg mb-4">Hesap Bilgileri</h3>
          <div className="flex items-center gap-4 mb-6">
            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-16">
                <span className="text-2xl font-bold">{user.full_name.charAt(0).toUpperCase()}</span>
              </div>
            </div>
            <div>
              <p className="text-xl font-bold">{user.full_name}</p>
              <p className="text-sm text-base-content/50">@{user.username}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-base-200">
              <Mail className="w-5 h-5 text-base-content/40 mt-0.5" />
              <div>
                <p className="text-xs text-base-content/40 mb-0.5">Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-base-200">
              <User className="w-5 h-5 text-base-content/40 mt-0.5" />
              <div>
                <p className="text-xs text-base-content/40 mb-0.5">Kullanıcı Adı</p>
                <p className="font-medium">@{user.username}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-base-200">
              <Shield className="w-5 h-5 text-base-content/40 mt-0.5" />
              <div>
                <p className="text-xs text-base-content/40 mb-0.5">Rol</p>
                <p className="font-medium">{user.role === "owner" ? "Yönetici" : "Personel"}</p>
              </div>
            </div>

            {user.department && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-base-200">
                <Building className="w-5 h-5 text-base-content/40 mt-0.5" />
                <div>
                  <p className="text-xs text-base-content/40 mb-0.5">Departman</p>
                  <p className="font-medium">{user.department}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      <div className="card bg-base-100 border border-base-300">
        <div className="card-body">
          <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <KeyRound className="w-5 h-5" />
            Şifre Değiştir
          </h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="form-control">
              <label className="label pb-1"><span className="label-text">Mevcut Şifre <span className="text-error">*</span></span></label>
              <div className="relative">
                <input
                  {...register("current_password")}
                  type={showCurrent ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className={`input input-bordered w-full pr-10 ${errors.current_password ? "input-error" : ""}`}
                />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content">
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.current_password && <label className="label pt-1"><span className="label-text-alt text-error">{errors.current_password.message}</span></label>}
            </div>

            <div className="form-control">
              <label className="label pb-1"><span className="label-text">Yeni Şifre <span className="text-error">*</span></span></label>
              <div className="relative">
                <input
                  {...register("new_password")}
                  type={showNew ? "text" : "password"}
                  placeholder="En az 6 karakter"
                  autoComplete="new-password"
                  className={`input input-bordered w-full pr-10 ${errors.new_password ? "input-error" : ""}`}
                />
                <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content">
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.new_password && <label className="label pt-1"><span className="label-text-alt text-error">{errors.new_password.message}</span></label>}
            </div>

            <div className="form-control">
              <label className="label pb-1"><span className="label-text">Yeni Şifre Tekrar <span className="text-error">*</span></span></label>
              <div className="relative">
                <input
                  {...register("confirm_password")}
                  type={showConfirm ? "text" : "password"}
                  placeholder="Şifrenizi tekrar girin"
                  autoComplete="new-password"
                  className={`input input-bordered w-full pr-10 ${errors.confirm_password ? "input-error" : ""}`}
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.confirm_password && <label className="label pt-1"><span className="label-text-alt text-error">{errors.confirm_password.message}</span></label>}
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={isSubmitting} className="btn btn-primary gap-2">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                {isSubmitting ? "Değiştiriliyor..." : "Şifreyi Değiştir"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
