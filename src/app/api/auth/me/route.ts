import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createErrorResponse } from "@/lib/api/helpers";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return createErrorResponse("Oturum bulunamadı", 401);
  }

  return NextResponse.json({ user });
}
