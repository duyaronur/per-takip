import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { verifyPassword } from "@/lib/auth/password";
import {
  generateSessionToken,
  hashToken,
  getSessionExpiresAt,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  createErrorResponse,
  writeAuditLog,
  getClientIp,
} from "@/lib/api/helpers";

const loginSchema = z.object({
  email: z.string().min(1, "Email zorunludur"),
  password: z.string().min(1, "Şifre zorunludur"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz istek",
        400
      );
    }

    const { email, password } = parsed.data;
    const ip = getClientIp(req);

    // Find user by email or username
    const { data: user } = await supabase
      .from("users")
      .select("id, full_name, email, username, password_hash, role, department, is_active, deleted_at")
      .or(`email.eq.${email.toLowerCase()},username.eq.${email}`)
      .is("deleted_at", null)
      .maybeSingle();

    if (!user) {
      return createErrorResponse("Email veya şifre hatalı", 401);
    }

    if (!user.is_active) {
      return createErrorResponse(
        "Hesabınız pasif durumda. Lütfen yönetici ile iletişime geçin.",
        403
      );
    }

    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      return createErrorResponse("Email veya şifre hatalı", 401);
    }

    // Create session
    const token = generateSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = getSessionExpiresAt();

    const { error: sessionError } = await supabase.from("sessions").insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      token_hash: tokenHash,
      ip_address: ip,
      user_agent: req.headers.get("user-agent") || null,
      expires_at: expiresAt.toISOString(),
    });

    if (sessionError) {
      console.error("Session insert error:", sessionError);
      return createErrorResponse("Oturum oluşturulamadı", 500);
    }

    // Update last login
    await supabase
      .from("users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", user.id);

    // Audit log
    await writeAuditLog({
      actorUserId: user.id,
      entityType: "session",
      entityId: user.id,
      action: "auth.login",
      newValues: { email: user.email, role: user.role },
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    // Set cookie
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        department: user.department,
      },
      redirectTo: user.role === "owner" ? "/owner/dashboard" : "/employee/tasks",
    });
  } catch (error) {
    console.error("Login error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
