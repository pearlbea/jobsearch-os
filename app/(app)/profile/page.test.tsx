import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ProfilePage from "./page";
import { requireUser } from "@/lib/neon/require-user";
import { sql } from "@/lib/neon/db";

vi.mock("@/lib/neon/require-user", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

describe("ProfilePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({ user: { id: "user-123", email: "pearl@example.com", name: "Pearl", emailVerified: false, createdAt: new Date(), updatedAt: new Date(), banned: false } });
    vi.mocked(sql).mockResolvedValue([{ id: "user-123", full_name: "Pearl Latteier", email: "pearl@example.com", resume: "Resume", created_at: "2026-08-01T00:00:00Z", updated_at: null }]);
  });

  it("loads the signed-in user's Neon profile", async () => {
    render(await ProfilePage());
    expect(sql).toHaveBeenCalled();
    expect(screen.getByDisplayValue("Pearl Latteier")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Resume")).toBeInTheDocument();
  });

  it("passes an empty state when the profile row is absent", async () => {
    vi.mocked(sql).mockResolvedValueOnce([]);
    render(await ProfilePage());
    expect(screen.getByPlaceholderText(/e\.g\. Jane Doe/i)).toBeInTheDocument();
  });
});
