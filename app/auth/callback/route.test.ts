// @vitest-environment node
import { describe, it, expect } from "vitest";
import { GET } from "@/app/auth/callback/route";
import { NextRequest } from "next/server";

describe("GET /auth/callback", () => {
  it("redirects obsolete callback links to Neon Auth login", async () => {
    const response = GET(new NextRequest("http://localhost:3000/auth/callback?code=old"));
    expect(response.headers.get("location")).toBe("http://localhost:3000/login");
  });
});
