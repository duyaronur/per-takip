import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

// Session cookie'sinden role bilgisi alıp dashboard'a yönlendir
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (user.role === "owner") {
    return NextResponse.redirect(new URL("/owner/dashboard", req.url));
  }

  return NextResponse.redirect(new URL("/employee/tasks", req.url));
}
