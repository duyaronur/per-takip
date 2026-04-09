export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          username: string | null;
          password_hash: string;
          role: "owner" | "employee";
          department: string | null;
          is_active: boolean;
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          full_name: string;
          email: string;
          username?: string | null;
          password_hash: string;
          role?: "owner" | "employee";
          department?: string | null;
          is_active?: boolean;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          username?: string | null;
          password_hash?: string;
          role?: "owner" | "employee";
          department?: string | null;
          is_active?: boolean;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          id: string;
          user_id: string;
          token_hash: string;
          ip_address: string | null;
          user_agent: string | null;
          expires_at: string;
          created_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          token_hash: string;
          ip_address?: string | null;
          user_agent?: string | null;
          expires_at: string;
          created_at?: string;
          revoked_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          token_hash?: string;
          ip_address?: string | null;
          user_agent?: string | null;
          expires_at?: string;
          created_at?: string;
          revoked_at?: string | null;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          assigned_to_user_id: string;
          created_by_user_id: string;
          priority: "low" | "medium" | "high" | "critical";
          status: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled";
          start_at: string;
          due_at: string;
          submitted_completed_at: string | null;
          approved_completed_at: string | null;
          approval_note: string | null;
          rejection_note: string | null;
          department: string | null;
          tags: string[];
          attachment_url: string | null;
          extra_note: string | null;
          is_deleted: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          assigned_to_user_id: string;
          created_by_user_id: string;
          priority?: "low" | "medium" | "high" | "critical";
          status?: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled";
          start_at: string;
          due_at: string;
          submitted_completed_at?: string | null;
          approved_completed_at?: string | null;
          approval_note?: string | null;
          rejection_note?: string | null;
          department?: string | null;
          tags?: string[];
          attachment_url?: string | null;
          extra_note?: string | null;
          is_deleted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          assigned_to_user_id?: string;
          created_by_user_id?: string;
          priority?: "low" | "medium" | "high" | "critical";
          status?: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled";
          start_at?: string;
          due_at?: string;
          submitted_completed_at?: string | null;
          approved_completed_at?: string | null;
          approval_note?: string | null;
          rejection_note?: string | null;
          department?: string | null;
          tags?: string[];
          attachment_url?: string | null;
          extra_note?: string | null;
          is_deleted?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_status_history: {
        Row: {
          id: string;
          task_id: string;
          old_status: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled" | null;
          new_status: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled";
          changed_by_user_id: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          old_status?: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled" | null;
          new_status: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled";
          changed_by_user_id: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          old_status?: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled" | null;
          new_status?: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "cancelled";
          changed_by_user_id?: string;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      task_comments: {
        Row: {
          id: string;
          task_id: string;
          user_id: string;
          comment: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          user_id: string;
          comment: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          user_id?: string;
          comment?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_user_id: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          old_values: Json | null;
          new_values: Json | null;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_user_id?: string | null;
          entity_type: string;
          entity_id: string;
          action: string;
          old_values?: Json | null;
          new_values?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_user_id?: string | null;
          entity_type?: string;
          entity_id?: string;
          action?: string;
          old_values?: Json | null;
          new_values?: Json | null;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          type: "general" | "task_assigned" | "task_submitted" | "task_approved" | "task_rejected" | "task_reminder";
          is_read: boolean;
          related_task_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          message: string;
          type?: "general" | "task_assigned" | "task_submitted" | "task_approved" | "task_rejected" | "task_reminder";
          is_read?: boolean;
          related_task_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          message?: string;
          type?: "general" | "task_assigned" | "task_submitted" | "task_approved" | "task_rejected" | "task_reminder";
          is_read?: boolean;
          related_task_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
