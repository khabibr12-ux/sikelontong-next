import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/pos/seed") return NextResponse.next();
  if (request.nextUrl.pathname === "/login" || request.nextUrl.pathname.startsWith("/_next") || request.nextUrl.pathname === "/favicon.ico" || request.nextUrl.pathname === "/warungku-logo.png") return NextResponse.next();
  if (!request.cookies.has("sikelontong_session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api/auth).*)"] };
