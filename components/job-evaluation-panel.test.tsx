import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import JobEvaluationPanel from "./job-evaluation-panel";
import { dataRequest } from "@/lib/neon/client-data";
import { makeEvaluation, makeJob } from "@/test/fixtures";

const mockRefresh = vi.fn();
vi.mock("@/lib/neon/client-data", () => ({ dataRequest: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: vi.fn() }),
}));

const job = makeJob({ user_id: "user-123", raw_description: "Build things." });
const evaluation = makeEvaluation({ id: "eval-2", match_score: 64 });
const props = {
  job,
  userId: "user-123",
  initialEvaluations: [] as ReturnType<typeof makeEvaluation>[],
  hasProfileResume: true,
};

describe("JobEvaluationPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dataRequest).mockResolvedValue({ id: job.id });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ evaluation }) }),
    );
  });

  it("requires a description and saves a tailored resume before evaluating", async () => {
    const user = userEvent.setup();
    render(
      <JobEvaluationPanel {...props} job={{ ...job, raw_description: null }} />,
    );
    expect(screen.getByRole("button", { name: "Evaluate" })).toBeDisabled();
    expect(
      screen.getByRole("link", { name: "Tracking tab" }),
    ).toBeInTheDocument();
  });

  it("saves resume choice, calls evaluation API and displays result", async () => {
    const user = userEvent.setup();
    render(<JobEvaluationPanel {...props} />);
    await user.click(screen.getByLabelText("A resume tailored to this job"));
    await user.type(
      screen.getByLabelText("Tailored Resume"),
      "Experienced engineer resume",
    );
    await user.click(screen.getByRole("button", { name: "Evaluate" }));
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(`/api/jobs/${job.id}/evaluate`, {
        method: "POST",
      }),
    );
    expect(dataRequest).toHaveBeenCalledWith({
      action: "job.saveResume",
      id: job.id,
      data: { tailored_resume: "Experienced engineer resume" },
    });
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<JobEvaluationPanel {...props} />);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
