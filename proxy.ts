import { auth } from "@/lib/neon/auth";

export const proxy = auth.middleware({
  loginUrl: "/login",
  publicRoutes: ["/", "/login"],
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
