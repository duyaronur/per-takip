import { supabase } from "@/lib/db/supabase-admin";
import { getSessionToken, hashToken } from "@/lib/auth/session";
import { CurrentUser } from "@/types";

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const token = await getSessionToken();
    if (!token) return null;

    const tokenHash = hashToken(token);
    const now = new Date().toISOString();

    const { data: session } = await supabase
      .from("sessions")
      .select("*, user:users!user_id(id, full_name, email, username, role, department, is_active, deleted_at)")
      .eq("token_hash", tokenHash)
      .is("revoked_at", null)
      .gt("expires_at", now)
      .maybeSingle();

    if (!session) return null;
    const user = session.user as { id: string; full_name: string; email: string; username: string | null; role: string; department: string | null; is_active: boolean; deleted_at: string | null };
    if (!user.is_active) return null;
    if (user.deleted_at) return null;

    return {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      username: user.username,
      role: user.role as "owner" | "employee",
      department: user.department,
      is_active: user.is_active,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireOwner(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "owner") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
