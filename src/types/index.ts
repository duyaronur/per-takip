// Enum-like const objects (usable as both types and values)
export const TaskStatus = {
  pending: "pending",
  in_progress: "in_progress",
  submitted: "submitted",
  approved: "approved",
  rejected: "rejected",
  cancelled: "cancelled",
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const Priority = {
  low: "low",
  medium: "medium",
  high: "high",
  critical: "critical",
} as const;
export type Priority = (typeof Priority)[keyof typeof Priority];

export const Role = {
  owner: "owner",
  employee: "employee",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const NotificationType = {
  task_assigned: "task_assigned",
  task_submitted: "task_submitted",
  task_approved: "task_approved",
  task_rejected: "task_rejected",
  task_overdue: "task_overdue",
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export interface User {
  id: string;
  full_name: string;
  email: string;
  username: string | null;
  role: Role;
  department: string | null;
  is_active: boolean;
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface Session {
  id: string;
  user_id: string;
  token_hash: string;
  ip_address: string | null;
  user_agent: string | null;
  expires_at: Date;
  created_at: Date;
  revoked_at: Date | null;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  assigned_to_user_id: string;
  created_by_user_id: string;
  priority: Priority;
  status: TaskStatus;
  start_at: Date;
  due_at: Date;
  submitted_completed_at: Date | null;
  approved_completed_at: Date | null;
  approval_note: string | null;
  rejection_note: string | null;
  department: string | null;
  tags: string[];
  attachment_url: string | null;
  extra_note: string | null;
  is_deleted: boolean;
  created_at: Date;
  updated_at: Date;
  assignedUser?: User;
  createdByUser?: User;
}

export interface TaskWithRelations extends Task {
  assignedUser: User;
  createdByUser: User;
  _count?: {
    comments: number;
  };
}

export interface TaskStatusHistory {
  id: string;
  task_id: string;
  old_status: TaskStatus | null;
  new_status: TaskStatus;
  changed_by_user_id: string;
  note: string | null;
  created_at: Date;
  changed_by?: User;
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  comment: string;
  created_at: Date;
  updated_at: Date;
  user?: User;
}

export interface AuditLog {
  id: string;
  actor_user_id: string | null;
  entity_type: string;
  entity_id: string;
  action: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: Date;
  actor?: User;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  related_task_id: string | null;
  created_at: Date;
}

export interface DashboardSummary {
  totalOpenTasks: number;
  pendingApprovalTasks: number;
  overdueTasks: number;
  criticalTasks: number;
  todayStartingTasks: number;
  thisWeekDueTasks: number;
  totalCompletedTasks: number;
  tasksByStatus: { status: TaskStatus; count: number }[];
  tasksByPriority: { priority: Priority; count: number }[];
  tasksByEmployee: { employee: User; count: number }[];
  weeklyCompletedTrend: { date: string; count: number }[];
  recentActivities: AuditLog[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code?: string;
  field?: string;
}

export type SortOrder = "asc" | "desc";

export interface TaskFilters {
  [key: string]: unknown;
  status?: TaskStatus | TaskStatus[];
  priority?: Priority | Priority[];
  assignedTo?: string;
  department?: string;
  startDateFrom?: string;
  startDateTo?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  overdue?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: SortOrder;
}

export interface UserFilters {
  role?: Role;
  department?: string;
  isActive?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CurrentUser {
  id: string;
  full_name: string;
  email: string;
  username: string | null;
  role: Role;
  department: string | null;
  is_active: boolean;
}
