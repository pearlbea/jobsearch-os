import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import TrackerPage from "./page";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";
import { makeJob } from "@/test/fixtures";

vi.mock("@/lib/neon/require-user", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));

describe("TrackerPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "user-123", email: "pearl@example.com", name: "Pearl", emailVerified: false, createdAt: new Date(), updatedAt: new Date(), banned: false } });
    vi.mocked(sql).mockResolvedValue([]);
  });

  it("shows an empty state for a user with no jobs", async () => {
    render(await TrackerPage());
    expect(screen.getByRole("heading", { name: "Job Tracker" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add New Job" })).toHaveAttribute("href", "/tracker/new");
    expect(screen.getByText(/No jobs yet/)).toBeInTheDocument();
  });

  it("renders job links from the Neon query", async () => {
    vi.mocked(sql).mockResolvedValueOnce([
      makeJob({ id: "job-2", user_id: "user-123", role_title: "Staff Engineer", status: "applied" }),
      makeJob({ id: "job-1", user_id: "user-123", role_title: "Engineering Manager" }),
    ]);
    render(await TrackerPage());
    expect(sql).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /Staff Engineer, Acme/ })).toHaveAttribute("href", "/tracker/job-2");
    expect(screen.getByText("Applied")).toBeInTheDocument();
  });
});
