"use client";

import { Bell, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { CurrentUser } from "@/types";
import { getInitials } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";

interface TopbarProps {
  user: CurrentUser;
  title?: string;
}

export function Topbar({ user, title }: TopbarProps) {
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  const { data: notifData } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: async () => {
      const res = await fetch("/api/notifications?unread=true&pageSize=5");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    refetchInterval: 30000,
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const unreadCount = notifData?.total || 0;
  const notifications = notifData?.data || [];

  return (
    <header className="h-16 border-b border-base-300 bg-base-100 flex items-center justify-between px-6 sticky top-0 z-20">
      <div>
        {title && (
          <h1 className="text-lg font-semibold text-base-content">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === "dark" ? "corporate" : "dark")}
          className="btn btn-ghost btn-sm btn-circle"
          title="Tema Değiştir"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Notifications */}
        <div className="dropdown dropdown-end">
          <button tabIndex={0} className="btn btn-ghost btn-sm btn-circle relative">
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="badge badge-xs badge-error absolute -top-1 -right-1">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
          <div
            tabIndex={0}
            className="dropdown-content z-[1] menu shadow bg-base-100 rounded-box w-80 border border-base-300 mt-2"
          >
            <div className="p-3 border-b border-base-300 flex items-center justify-between">
              <span className="font-semibold text-sm">Bildirimler</span>
              {unreadCount > 0 && (
                <span className="badge badge-primary badge-sm">{unreadCount} yeni</span>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-base-content/50">
                Bildirim bulunmuyor
              </div>
            ) : (
              <ul className="max-h-80 overflow-y-auto">
                {notifications.map((n: { id: string; title: string; message: string; is_read: boolean; related_task_id?: string }) => (
                  <li key={n.id}>
                    <button
                      className={`w-full text-left p-3 hover:bg-base-200 transition-colors ${
                        !n.is_read ? "bg-primary/5" : ""
                      }`}
                      onClick={() => {
                        if (!n.is_read) markRead.mutate(n.id);
                      }}
                    >
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-base-content/60 mt-1 line-clamp-2">
                        {n.message}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Avatar */}
        <div className="flex items-center gap-2">
          <div className="avatar placeholder">
            <div className="bg-primary text-primary-content rounded-full w-8">
              <span className="text-xs font-bold">{getInitials(user.full_name)}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
