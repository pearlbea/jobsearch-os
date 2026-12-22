import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { ProfileForm } from "./profile-form";
import { dataRequest } from "@/lib/neon/client-data";

const mockRefresh = vi.fn();
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mockRefresh, push: mockPush }) }));
vi.mock("@/lib/neon/client-data", () => ({ dataRequest: vi.fn() }));

const profile = {
  id: "user-123", full_name: "Pearl Latteier", email: "test@example.com",
  resume: "Experienced software leader with background in internal tools.",
  created_at: "2026-08-01T00:00:00Z", updated_at: "2026-08-01T00:00:00Z",
};

describe("ProfileForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dataRequest).mockResolvedValue(profile);
  });

  it("renders profile fields and saves them through the Neon API", async () => {
    const user = userEvent.setup();
    render(<ProfileForm initialProfile={profile} userEmail="test@example.com" />);
    const name = screen.getByDisplayValue("Pearl Latteier");
    await user.clear(name);
    await user.type(name, "Pearl L.");
    await user.click(screen.getByRole("button", { name: /Save Profile/i }));
    await waitFor(() => expect(dataRequest).toHaveBeenCalledWith({ action: "profile.save", data: {
      full_name: "Pearl L.", email: "test@example.com", resume: profile.resume,
    } }));
    expect(screen.getByText("Profile updated successfully!")).toBeInTheDocument();
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("routes first-time profile saves to the tracker", async () => {
    const user = userEvent.setup();
    render(<ProfileForm initialProfile={null} userEmail="test@example.com" />);
    await user.type(screen.getByPlaceholderText(/e\.g\. Jane Doe/i), "Pearl Latteier");
    await user.type(screen.getByPlaceholderText(/paste your resume here/i), "Experienced software leader.");
    await user.click(screen.getByRole("button", { name: /Save Profile/i }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/tracker"));
    expect(dataRequest).toHaveBeenCalledWith({ action: "profile.save", data: {
      full_name: "Pearl Latteier", email: "test@example.com", resume: "Experienced software leader.",
    } });
  });

  it("shows an error returned by the Neon data request", async () => {
    vi.mocked(dataRequest).mockRejectedValueOnce(new Error("Database connection failed"));
    const user = userEvent.setup();
    render(<ProfileForm initialProfile={profile} userEmail="test@example.com" />);
    await user.click(screen.getByRole("button", { name: /Save Profile/i }));
    expect(await screen.findByText("Database connection failed")).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<ProfileForm initialProfile={profile} userEmail="test@example.com" />);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
