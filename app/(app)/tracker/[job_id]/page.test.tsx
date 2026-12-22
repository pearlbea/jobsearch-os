import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import JobPage from "./page";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { makeJob } from "@/test/fixtures";

vi.mock("@/lib/neon/require-user", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
const props = (job_id = "00000000-0000-0000-0000-000000000001") => ({ params: Promise.resolve({ job_id }) }) as PageProps<"/tracker/[job_id]">;
const job = makeJob({ user_id: "user-123", role_title: "Staff Engineer", company_name: "Acme", status: "interviewing" });

describe("JobPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "user-123", email: "pearl@example.com", name: "Pearl", emailVerified: false, createdAt: new Date(), updatedAt: new Date(), banned: false } });
    vi.mocked(sql).mockResolvedValue([job]);
  });

  it("loads and renders the owned job from Neon", async () => {
    render(await JobPage(props()));
    expect(screen.getByRole("heading", { name: "Staff Engineer" })).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toHaveValue("interviewing");
  });

  it("404s when the scoped job query returns no row", async () => {
    vi.mocked(sql).mockResolvedValueOnce([]);
    await expect(JobPage(props())).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
