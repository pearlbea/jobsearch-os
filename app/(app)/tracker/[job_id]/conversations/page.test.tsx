import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import JobConversationsPage from "./page";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { loadJob } from "@/lib/neon/load-job";
import { makeInteraction, makeJob } from "@/test/fixtures";

vi.mock("@/lib/neon/require-user", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));
vi.mock("@/lib/neon/load-job", () => ({ loadJob: vi.fn(), unwrapJob: (value: unknown) => value }));
vi.mock("@/components/job-interactions", () => ({ default: ({ initialInteractions }: { initialInteractions: unknown[] }) => <div data-testid="interactions">{initialInteractions.length}</div> }));

const job = makeJob({ user_id: "user-123", role_title: "Staff Engineer", company_name: "Acme" });
const props = { params: Promise.resolve({ job_id: "job-1" }) } as PageProps<"/tracker/[job_id]/conversations">;

describe("JobConversationsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "user-123", email: "pearl@example.com", name: "Pearl", emailVerified: false, createdAt: new Date(), updatedAt: new Date(), banned: false } });
    vi.mocked(loadJob).mockResolvedValue(job);
    vi.mocked(sql).mockResolvedValueOnce([makeInteraction({ user_id: "user-123" })]);
  });

  it("loads the owned job's interactions from Neon", async () => {
    render(await JobConversationsPage(props));
    expect(screen.getByRole("heading", { name: /Staff Engineer.*Acme/ })).toBeInTheDocument();
    expect(screen.getByTestId("interactions")).toHaveTextContent("1");
    expect(loadJob).toHaveBeenCalledWith("user-123", "job-1");
    expect(sql).toHaveBeenCalledTimes(1);
  });
});
