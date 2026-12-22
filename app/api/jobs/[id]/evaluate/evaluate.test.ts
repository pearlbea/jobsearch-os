// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/jobs/[id]/evaluate/route";
import { auth } from "@/lib/neon/auth";
import { sql } from "@/lib/neon/db";

vi.mock("@/lib/neon/auth", () => ({ auth: { getSession: vi.fn() } }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));

const request = () => new NextRequest("http://localhost:3000/api/jobs/job-1/evaluate", { method: "POST" });
const context = { params: Promise.resolve({ id: "job-1" }) };

describe("POST /api/jobs/[id]/evaluate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.getSession).mockResolvedValue({ data: null, error: null });
    vi.mocked(sql).mockResolvedValue([]);
  });

  it("rejects requests without an authenticated Neon session", async () => {
    const response = await POST(request(), context);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
    expect(sql).not.toHaveBeenCalled();
  });

  it("looks up jobs with the authenticated user ID and returns not found", async () => {
    vi.mocked(auth.getSession).mockResolvedValue({ data: { user: { id: "user-123", email: "pearl@example.com" } }, error: null });
    const response = await POST(request(), context);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Job not found" });
    expect(sql).toHaveBeenCalledTimes(1);
  });
});
