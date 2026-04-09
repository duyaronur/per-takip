import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const SESSION_COOKIE_NAME = "session_token";

// Middleware üzerinde Prisma kullanamıyoruz (Edge Runtime kısıtı)
// Bu yüzden sadece cookie varlığını kontrol ediyoruz
// Gerçek yetki kontrolü API handler'larda yapılıyor

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  // Login sayfasına gelen istekler: middleware karışmıyor,
  // server component (LoginPage) getCurrentUser() ile hallediyor
  if (pathname === "/login") {
    return NextResponse.next();
  }

  // Kök URL'yi login'e yönlendir (cookie yoksa)
  if (pathname === "/") {
    if (!sessionToken) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    // Cookie varsa, server component'e bırak
    return NextResponse.next();
  }

  // Korumalı route'lar: /owner/* ve /employee/*
  if (pathname.startsWith("/owner") || pathname.startsWith("/employee")) {
    if (!sessionToken) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/owner/:path*",
    "/employee/:path*",
  ],
};
