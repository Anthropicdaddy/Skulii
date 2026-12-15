import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const publicRoutes = [
  "/",
  "/sign-in",
  "/sign-up",
  "/auth/:path*",
  "/demo",
  "/pricing",
  "/about",
  "/contact",
];

const roleRoutes: Record<string, string[]> = {
  "/admin": ["super_admin", "school_admin"],
  "/teacher": ["super_admin", "school_admin", "teacher"],
  "/finance": ["super_admin", "school_admin"],
};

export default clerkMiddleware((auth: any, req: any, event: any) => {
  const { userId, sessionClaims } = auth;
  const role = sessionClaims?.role as string | undefined;
  const pathname = req.nextUrl.pathname;

  // Signed-in users on public routes -> dashboard
  if (userId && publicRoutes.includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Role-based access control
  for (const [path, allowedRoles] of Object.entries(roleRoutes)) {
    if (pathname.startsWith(path)) {
      if (!role || !allowedRoles.includes(role)) {
        return NextResponse.redirect(new URL("/unauthorized", req.url));
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
