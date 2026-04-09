import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/db/supabase-admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { hashPassword } from "@/lib/auth/password";
import {
  createErrorResponse,
  writeAuditLog,
  getClientIp,
} from "@/lib/api/helpers";

import { Role } from "@/types";

const createUserSchema = z.object({
  full_name: z.string().min(2, "Ad soyad en az 2 karakter olmalı").max(100),
  email: z.string().email("Geçerli bir email adresi girin"),
  username: z.string().min(3).max(50).optional().nullable(),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı").max(100),
  role: z.enum(["owner", "employee"]).default("employee"),
  department: z.string().max(100).optional().nullable(),
  is_active: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return createErrorResponse("Yetkisiz erişim", 401);
    if (user.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") as Role | null;
    const department = searchParams.get("department");
    const isActive = searchParams.get("isActive");
    const search = searchParams.get("search");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20")));

    const buildQuery = (q: ReturnType<typeof supabase.from>) => {
      let query = q.is("deleted_at", null);
      if (role) query = query.eq("role", role);
      if (department) query = query.eq("department", department);
      if (isActive !== null) query = query.eq("is_active", isActive === "true");
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,username.ilike.%${search}%`);
      }
      return query;
    };

    const { count: total } = await buildQuery(supabase.from("users").select("*", { count: "exact", head: true }));

    const { data: users, error } = await buildQuery(
      supabase.from("users").select("id, full_name, email, username, role, department, is_active, last_login_at, created_at, updated_at")
    )
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);

    if (error) throw error;

    // For each user, get active task count
    const usersWithCount = await Promise.all(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (users ?? []).map(async (u: any) => {
        const { count: taskCount } = await supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("assigned_to_user_id", u.id)
          .eq("is_deleted", false)
          .not("status", "in", "(approved,cancelled)");
        return { ...u, _count: { tasks_assigned: taskCount ?? 0 } };
      })
    );

    return NextResponse.json({
      data: usersWithCount,
      total: total ?? 0,
      page,
      pageSize,
      totalPages: Math.ceil((total ?? 0) / pageSize),
    });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return createErrorResponse("Yetkisiz erişim", 401);
    if (currentUser.role !== "owner") return createErrorResponse("Yetkisiz erişim", 403);

    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return createErrorResponse(
        parsed.error.errors[0]?.message || "Geçersiz form verisi",
        400
      );
    }

    const {
      full_name,
      email,
      username,
      password,
      role,
      department,
      is_active,
    } = parsed.data;

    // Check duplicate email/username
    let conflictQuery = supabase
      .from("users")
      .select("id, email, username")
      .is("deleted_at", null);

    if (username) {
      conflictQuery = conflictQuery.or(`email.eq.${email.toLowerCase()},username.eq.${username}`);
    } else {
      conflictQuery = conflictQuery.eq("email", email.toLowerCase());
    }

    const { data: existing } = await conflictQuery.maybeSingle();

    if (existing) {
      if (existing.email === email.toLowerCase()) {
        return createErrorResponse("Bu email adresi zaten kullanımda", 409);
      }
      return createErrorResponse("Bu kullanıcı adı zaten kullanımda", 409);
    }

    const passwordHash = await hashPassword(password);
    const { data: newUser, error: insertError } = await supabase
      .from("users")
      .insert({
        id: crypto.randomUUID(),
        full_name,
        email: email.toLowerCase(),
        username: username || null,
        password_hash: passwordHash,
        role: role as Role,
        department: department || null,
        is_active,
      })
      .select("id, full_name, email, username, role, department, is_active, created_at")
      .single();

    if (insertError) throw insertError;

    await writeAuditLog({
      actorUserId: currentUser.id,
      entityType: "user",
      entityId: newUser.id,
      action: "user.created",
      newValues: { email: newUser.email, role: newUser.role },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    console.error("POST /api/users error:", error);
    return createErrorResponse("Sunucu hatası", 500);
  }
}
