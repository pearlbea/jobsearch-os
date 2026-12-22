import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import NewJobForm from "./new-job-form";
import { dataRequest } from "@/lib/neon/client-data";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush, refresh: vi.fn() }) }));
vi.mock("@/lib/neon/client-data", () => ({ dataRequest: vi.fn() }));

describe("NewJobForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dataRequest).mockResolvedValue({ id: "job-9" });
  });

  it("creates a job through the authenticated Neon data route", async () => {
    const user = userEvent.setup();
    render(<NewJobForm />);
    await user.type(screen.getByLabelText("Role Title"), " Staff Engineer ");
    await user.type(screen.getByLabelText("Company Name"), "Acme");
    await user.click(screen.getByRole("button", { name: "Add Job" }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/tracker/job-9"));
    expect(dataRequest).toHaveBeenCalledWith({ action: "job.create", data: {
      role_title: "Staff Engineer", company_name: "Acme", job_url: null, raw_description: null,
    } });
  });

  it("keeps pasted description formatting", async () => {
    const user = userEvent.setup();
    render(<NewJobForm />);
    await user.type(screen.getByLabelText("Role Title"), "Staff Engineer");
    await user.type(screen.getByLabelText("Company Name"), "Acme");
    await user.type(screen.getByLabelText(/Job Description/), "  About the role:{enter}Build things.");
    await user.click(screen.getByRole("button", { name: "Add Job" }));
    await waitFor(() => expect(dataRequest).toHaveBeenCalledWith({ action: "job.create", data: expect.objectContaining({ raw_description: "  About the role:\nBuild things." }) }));
  });

  it("rejects blank required fields and reports API errors", async () => {
    const user = userEvent.setup();
    render(<NewJobForm />);
    await user.type(screen.getByLabelText("Role Title"), "   ");
    await user.type(screen.getByLabelText("Company Name"), "Acme");
    await user.click(screen.getByRole("button", { name: "Add Job" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Role title and company name are required.");
    expect(dataRequest).not.toHaveBeenCalled();
    vi.mocked(dataRequest).mockRejectedValueOnce(new Error("Database unavailable"));
    await user.clear(screen.getByLabelText("Role Title"));
    await user.type(screen.getByLabelText("Role Title"), "Staff Engineer");
    await user.click(screen.getByRole("button", { name: "Add Job" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<NewJobForm />);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
