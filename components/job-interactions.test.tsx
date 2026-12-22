import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import JobInteractions from "./job-interactions";
import { dataRequest } from "@/lib/neon/client-data";
import { makeInteraction } from "@/test/fixtures";
import type { Interaction } from "@/types/database";

const mockRefresh = vi.fn();
vi.mock("@/lib/neon/client-data", () => ({ dataRequest: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh }) }));
const interaction = makeInteraction({ id: "int-1", user_id: "user-123", occurred_at: "2026-09-10T15:00:00Z", interviewer_names: ["Dana"], outcome: "scheduled", notes: "Went well." });
const props = { jobId: "job-1", userId: "user-123", jobStatus: "bookmarked" as const, initialInteractions: [interaction] };

describe("JobInteractions", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(dataRequest).mockResolvedValue(null); });

  it("lists interactions and creates a new interaction through Neon", async () => {
    const created: Interaction = { ...interaction, id: "int-2", kind: "technical", occurred_at: null, interviewer_names: ["Sam", "Lee"], outcome: null, notes: null };
    vi.mocked(dataRequest).mockResolvedValueOnce(created);
    const user = userEvent.setup();
    render(<JobInteractions {...props} />);
    expect(screen.getByRole("heading", { name: /Recruiter Screen/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add Interaction" }));
    await user.selectOptions(screen.getByLabelText("Type"), "technical");
    await user.type(screen.getByLabelText("With"), "Sam, , Lee ");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: /Technical/ })).toBeInTheDocument());
    expect(dataRequest).toHaveBeenCalledWith({ action: "interaction.create", jobId: "job-1", data: expect.objectContaining({ kind: "technical", interviewer_names: ["Sam", "Lee"] }) });
  });

  it("updates an interaction", async () => {
    vi.mocked(dataRequest).mockResolvedValueOnce({ ...interaction, outcome: "cancelled" });
    const user = userEvent.setup();
    render(<JobInteractions {...props} />);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.selectOptions(screen.getByLabelText("Outcome"), "cancelled");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByText("Cancelled")).toBeInTheDocument());
    expect(dataRequest).toHaveBeenCalledWith({ action: "interaction.update", id: "int-1", data: expect.objectContaining({ outcome: "cancelled" }) });
  });

  it("deletes an interaction after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    render(<JobInteractions {...props} />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(dataRequest).toHaveBeenCalledWith({ action: "interaction.delete", id: "int-1" }));
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<JobInteractions {...props} />);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
