"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import toast from "react-hot-toast";

const loginSchema = z.object({
  email: z.string().min(1, "Email veya kullanıcı adı zorunludur"),
  password: z.string().min(1, "Şifre zorunludur"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormData) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error || "Giriş yapılamadı");
        return;
      }

      toast.success("Giriş başarılı!");
      router.push(json.redirectTo);
    } catch {
      toast.error("Sunucu bağlantı hatası");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="form-control">
        <label className="label pb-1">
          <span className="label-text font-medium">Email / Kullanıcı Adı</span>
        </label>
        <input
          {...register("email")}
          type="text"
          placeholder="email@firma.com"
          className={`input input-bordered w-full ${
            errors.email ? "input-error" : ""
          }`}
          autoComplete="username"
          disabled={isLoading}
        />
        {errors.email && (
          <label className="label pt-1">
            <span className="label-text-alt text-error">{errors.email.message}</span>
          </label>
        )}
      </div>

      <div className="form-control">
        <label className="label pb-1">
          <span className="label-text font-medium">Şifre</span>
        </label>
        <div className="relative">
          <input
            {...register("password")}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            className={`input input-bordered w-full pr-10 ${
              errors.password ? "input-error" : ""
            }`}
            autoComplete="current-password"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content transition-colors"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
        {errors.password && (
          <label className="label pt-1">
            <span className="label-text-alt text-error">
              {errors.password.message}
            </span>
          </label>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="btn btn-primary w-full mt-2 gap-2"
      >
        {isLoading ? (
          <span className="loading loading-spinner loading-sm" />
        ) : (
          <LogIn className="w-4 h-4" />
        )}
        {isLoading ? "Giriş yapılıyor..." : "Giriş Yap"}
      </button>

      {/* Demo credentials hint */}
      <div className="mt-4 p-3 bg-base-200 rounded-lg text-xs text-base-content/60 space-y-1">
        <p className="font-medium text-base-content/80">Demo Hesaplar:</p>
        <p>👑 owner@firma.com / owner123</p>
        <p>👤 mehmet@firma.com / employee123</p>
      </div>
    </form>
  );
}
