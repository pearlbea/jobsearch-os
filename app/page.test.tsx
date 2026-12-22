import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import Home from "./page";
import { auth } from "@/lib/neon/auth";
import { sql } from "@/lib/neon/db";

vi.mock("@/lib/neon/auth", () => ({ auth: { getSession: vi.fn() } }));
vi.mock("@/lib/neon/db", () => ({ sql: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

describe("Home page", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(sql).mockResolvedValue([]); });

  it("shows onboarding when signed out", async () => {
    vi.mocked(auth.getSession).mockResolvedValue({ data: null, error: null });
    render(await Home());
    expect(screen.getByRole("link", { name: "Already have a profile? Sign in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("button", { name: "Create your profile" })).toHaveAttribute("href", "/login?mode=sign-up");
    expect(sql).not.toHaveBeenCalled();
  });

  it("prompts a signed-in Neon user without a profile to create one", async () => {
    vi.mocked(auth.getSession).mockResolvedValue({ data: { user: { id: "user-123", email: "pearl@example.com" } }, error: null });
    render(await Home());
    expect(sql).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Create your profile" })).toHaveAttribute("href", "/profile");
    expect(screen.queryByRole("link", { name: /Sign in/ })).not.toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    vi.mocked(auth.getSession).mockResolvedValue({ data: null, error: null });
    const { container } = render(await Home());
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
