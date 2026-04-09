import { TaskStatus, Priority } from "@/types";
import { getTaskStatusLabel, getPriorityLabel } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface TaskStatusBadgeProps {
  status: TaskStatus | string;
  overdue?: boolean;
  dueAt?: string | null;
  className?: string;
}

const statusVariants: Record<string, string> = {
  pending: "badge-warning",
  in_progress: "badge-info",
  submitted: "badge-secondary",
  approved: "badge-success",
  rejected: "badge-error",
  cancelled: "badge-ghost",
};

export function TaskStatusBadge({ status, overdue, dueAt, className }: TaskStatusBadgeProps) {
  const isLate =
    overdue ||
    (dueAt != null &&
      new Date(dueAt) < new Date() &&
      status !== "approved" &&
      status !== "cancelled");
  if (
    isLate &&
    status !== "approved" &&
    status !== "cancelled"
  ) {
    return (
      <span className={cn("badge badge-error badge-sm", className)}>
        Gecikmiş
      </span>
    );
  }

  return (
    <span className={cn("badge badge-sm", statusVariants[status], className)}>
      {getTaskStatusLabel(status)}
    </span>
  );
}

interface PriorityBadgeProps {
  priority: Priority | string;
  className?: string;
}

const priorityVariants: Record<string, string> = {
  low: "badge-ghost",
  medium: "badge-info",
  high: "badge-warning",
  critical: "badge-error",
};

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  return (
    <span className={cn("badge badge-sm", priorityVariants[priority], className)}>
      {getPriorityLabel(priority)}
    </span>
  );
}
