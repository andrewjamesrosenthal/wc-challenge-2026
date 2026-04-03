import { auth } from "@/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Only require auth for write/action routes — browsing is public
  const protectedPaths = [
    "/entry/new",
    "/entry/edit",
    "/pool/create",
    "/pool/join",
    "/profile",
    "/admin",
  ];

  // Also protect any entry edit page: /entry/[id]/edit
  const isEntryEdit = /^\/entry\/[^/]+\/edit/.test(pathname);

  const isProtected =
    isEntryEdit ||
    protectedPaths.some((p) => pathname.startsWith(p));

  if (isProtected && !req.auth) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Admin-only routes
  if (pathname.startsWith("/admin") && !req.auth?.user?.isAdmin) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|public).*)",
  ],
};
