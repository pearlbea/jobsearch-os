import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import JobEvaluationPage from "./page";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { loadJob } from "@/lib/neon/load-job";
import { makeEvaluation, makeJob } from "@/test/fixtures";

vi.mock("@/lib/neon/require-user", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));
vi.mock("@/lib/neon/load-job", () => ({ loadJob: vi.fn(), unwrapJob: (value: unknown) => value }));
vi.mock("@/components/job-evaluation-panel", () => ({ default: ({ job, initialEvaluations, hasProfileResume }: { job: { role_title: string }; initialEvaluations: unknown[]; hasProfileResume: boolean }) => <div data-testid="evaluation-panel">{job.role_title}:{initialEvaluations.length}:{String(hasProfileResume)}</div> }));

const job = makeJob({ user_id: "user-123", role_title: "Staff Engineer", company_name: "Acme" });
const props = { params: Promise.resolve({ job_id: "job-1" }) } as PageProps<"/tracker/[job_id]/evaluation">;

describe("JobEvaluationPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "user-123", email: "pearl@example.com", name: "Pearl", emailVerified: false, createdAt: new Date(), updatedAt: new Date(), banned: false } });
    vi.mocked(loadJob).mockResolvedValue(job);
    vi.mocked(sql).mockResolvedValueOnce([makeEvaluation({ user_id: "user-123" })]).mockResolvedValueOnce([{ resume: "Profile resume." }]);
  });

  it("loads job, evaluation history and profile resume from Neon", async () => {
    render(await JobEvaluationPage(props));
    expect(screen.getByRole("heading", { name: /Staff Engineer.*Acme/ })).toBeInTheDocument();
    expect(screen.getByTestId("evaluation-panel")).toHaveTextContent("Staff Engineer:1:true");
    expect(loadJob).toHaveBeenCalledWith("user-123", "job-1");
    expect(sql).toHaveBeenCalledTimes(2);
  });
});
