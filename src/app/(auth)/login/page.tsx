import { LoginForm } from "./LoginForm";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role === "owner") redirect("/owner/dashboard");
    else redirect("/employee/tasks");
  }

  return (
    <div className="w-full max-w-sm">
      {/* Logo */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="w-8 h-8 text-primary-content"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-base-content">Personel Takip</h1>
        <p className="text-sm text-base-content/60 mt-1">
          Görev yönetim sistemi
        </p>
      </div>

      {/* Card */}
      <div className="card bg-base-100 shadow-xl border border-base-300">
        <div className="card-body p-8">
          <h2 className="text-lg font-semibold text-base-content mb-1">
            Giriş Yapın
          </h2>
          <p className="text-sm text-base-content/60 mb-6">
            Devam etmek için hesabınıza giriş yapın
          </p>
          <LoginForm />
        </div>
      </div>

      <p className="text-center text-xs text-base-content/40 mt-6">
        © 2025 Personel Takip Sistemi
      </p>
    </div>
  );
}
