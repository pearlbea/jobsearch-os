import { NextResponse } from "next/server";

// Neon Auth handles its callback through /api/auth/*; retain this path only
// as a safe landing for old email links.
export function GET(request: Request) {
  return NextResponse.redirect(new URL("/login", request.url));
}
