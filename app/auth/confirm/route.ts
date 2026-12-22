import { NextResponse } from "next/server";

// Neon Auth handles email verification through its own API routes.
export function GET(request: Request) {
  return NextResponse.redirect(new URL("/login", request.url));
}
