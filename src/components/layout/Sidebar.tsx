"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ListTodo,
  CheckSquare,
  PlusCircle,
  Users,
  ClipboardList,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CurrentUser } from "@/types";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

interface SidebarProps {
  user: CurrentUser;
}

const ownerLinks = [
  { href: "/owner/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/owner/tasks", label: "Yapılacak Görevler", icon: ListTodo },
  { href: "/owner/completed", label: "Biten Görevler", icon: CheckSquare },
  { href: "/owner/tasks/new", label: "Yeni Görev", icon: PlusCircle },
  { href: "/owner/users", label: "Kullanıcı Yönetimi", icon: Users },
  { href: "/owner/audit-logs", label: "Denetim Kayıtları", icon: ClipboardList },
];

const employeeLinks = [
  { href: "/employee/tasks", label: "Görevlerim", icon: ListTodo },
  { href: "/employee/profile", label: "Profilim", icon: Users },
];

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const links = user.role === "owner" ? ownerLinks : employeeLinks;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Çıkış yapılırken hata oluştu");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <aside
      className={cn(
        "sidebar-transition flex flex-col bg-base-200 border-r border-base-300 h-screen sticky top-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 p-4 border-b border-base-300 min-h-[65px]">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <Building2 className="w-5 h-5 text-primary-content" />
        </div>
        {!collapsed && (
          <span className="font-bold text-base-content truncate">Personel Takip</span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto sidebar-scroll">
        {links.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-content"
                  : "text-base-content/70 hover:bg-base-300 hover:text-base-content"
              )}
              title={collapsed ? label : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User info + logout */}
      <div className="p-2 border-t border-base-300">
        {!collapsed && (
          <div className="px-3 py-2 mb-1">
            <p className="text-sm font-medium text-base-content truncate">{user.full_name}</p>
            <p className="text-xs text-base-content/50 truncate">{user.email}</p>
            <span className="badge badge-sm badge-primary mt-1">
              {user.role === "owner" ? "Firma Sahibi" : "Personel"}
            </span>
          </div>
        )}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className={cn(
            "flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium text-error hover:bg-error/10 transition-colors",
            collapsed && "justify-center"
          )}
          title={collapsed ? "Çıkış Yap" : undefined}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>{loggingOut ? "Çıkılıyor..." : "Çıkış Yap"}</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-base-300 border border-base-300 flex items-center justify-center hover:bg-base-200 transition-colors z-10"
      >
        {collapsed ? (
          <ChevronRight className="w-3 h-3" />
        ) : (
          <ChevronLeft className="w-3 h-3" />
        )}
      </button>
    </aside>
  );
}
