import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO, isValid } from "date-fns";
import { tr } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string | null | undefined, fmt = "dd.MM.yyyy"): string {
  if (!date) return "-";
  const d = typeof date === "string" ? parseISO(date) : date;
  if (!isValid(d)) return "-";
  return format(d, fmt, { locale: tr });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  return formatDate(date, "dd.MM.yyyy HH:mm");
}

export function formatRelative(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? parseISO(date) : date;
  if (!isValid(d)) return "-";
  return formatDistanceToNow(d, { addSuffix: true, locale: tr });
}

export function isOverdue(dueAt: Date | string | null | undefined, status: string): boolean {
  if (!dueAt) return false;
  if (status === "approved" || status === "cancelled") return false;
  const due = typeof dueAt === "string" ? parseISO(dueAt) : dueAt;
  return due < new Date();
}

export function getTaskStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "Bekliyor",
    in_progress: "Devam Ediyor",
    submitted: "Tamamlama Bildirisi",
    approved: "Onaylandı",
    rejected: "Reddedildi",
    cancelled: "İptal Edildi",
  };
  return labels[status] || status;
}

export function getPriorityLabel(priority: string): string {
  const labels: Record<string, string> = {
    low: "Düşük",
    medium: "Orta",
    high: "Yüksek",
    critical: "Kritik",
  };
  return labels[priority] || priority;
}

export function getTaskStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "badge-warning",
    in_progress: "badge-info",
    submitted: "badge-secondary",
    approved: "badge-success",
    rejected: "badge-error",
    cancelled: "badge-ghost",
  };
  return colors[status] || "badge-ghost";
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: "badge-ghost",
    medium: "badge-info",
    high: "badge-warning",
    critical: "badge-error",
  };
  return colors[priority] || "badge-ghost";
}

export function getPriorityTremorColor(priority: string): string {
  const colors: Record<string, string> = {
    low: "gray",
    medium: "blue",
    high: "orange",
    critical: "red",
  };
  return colors[priority] || "gray";
}

export function getStatusTremorColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "yellow",
    in_progress: "blue",
    submitted: "purple",
    approved: "green",
    rejected: "red",
    cancelled: "gray",
  };
  return colors[status] || "gray";
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + "...";
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function buildSearchParams(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      if (Array.isArray(value)) {
        value.forEach((v) => sp.append(key, String(v)));
      } else {
        sp.set(key, String(value));
      }
    }
  });
  return sp.toString();
}
