import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import JobTrackerForm from "./job-tracker-form";
import { dataRequest } from "@/lib/neon/client-data";
import { makeJob } from "@/test/fixtures";

const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh, push: vi.fn() }) }));
vi.mock("@/lib/neon/client-data", () => ({ dataRequest: vi.fn() }));

const job = makeJob({ user_id: "user-123", company_name: "Acme", role_title: "Staff Engineer", location: "Madison, WI", raw_description: "Build things.", status: "applied", application_date: "2026-09-01", salary_range: "$150k–$180k", source: "LinkedIn", work_mode: "remote", match_score: 82, created_at: "2026-09-01T00:00:00Z" });

describe("JobTrackerForm", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(dataRequest).mockResolvedValue({ id: "job-1" }); });

  it("renders the current job values", () => {
    render(<JobTrackerForm job={job} />);
    expect(screen.getByLabelText("Role Title")).toHaveValue("Staff Engineer");
    expect(screen.getByLabelText("Status")).toHaveValue("applied");
    expect(screen.getByLabelText("Work Mode")).toHaveValue("remote");
    expect(screen.getByLabelText("Application Date")).toHaveValue("2026-09-01");
  });

  it("saves edits with blanks normalized and the job ID scoped on the server", async () => {
    const user = userEvent.setup();
    render(<JobTrackerForm job={job} />);
    await user.selectOptions(screen.getByLabelText("Status"), "interviewing");
    await user.type(screen.getByLabelText("Contact Person"), "Dana Recruiter");
    await user.clear(screen.getByLabelText("Salary Range"));
    await user.click(screen.getByLabelText("Recruiter reached out first"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(dataRequest).toHaveBeenCalledWith({ action: "job.update", id: "job-1", data: expect.objectContaining({ status: "interviewing", contact_person: "Dana Recruiter", salary_range: null, recruiter_initiated: true, notes: null }) }));
    expect(screen.getByText("Job updated successfully!")).toBeInTheDocument();
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("preserves job-description formatting and converts blank text to null", async () => {
    const user = userEvent.setup();
    render(<JobTrackerForm job={job} />);
    const description = screen.getByLabelText("Job Description");
    await user.clear(description);
    await user.type(description, "Role:{enter}  Build things.");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(dataRequest).toHaveBeenCalledWith({ action: "job.update", id: "job-1", data: expect.objectContaining({ raw_description: "Role:\n  Build things." }) }));
  });

  it("shows API errors and deletes through the Neon-backed job route", async () => {
    vi.mocked(dataRequest).mockRejectedValueOnce(new Error("Database unavailable"));
    const user = userEvent.setup();
    render(<JobTrackerForm job={job} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", request);
    await user.click(screen.getByRole("button", { name: "Delete Staff Engineer at Acme" }));
    await waitFor(() => expect(request).toHaveBeenCalledWith("/api/jobs/job-1", { method: "DELETE" }));
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<JobTrackerForm job={job} />);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
