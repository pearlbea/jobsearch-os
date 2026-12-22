import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { SignOutButton } from "./sign-out-button";
import { authClient } from "@/lib/neon/client";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush, refresh: mockRefresh }) }));
vi.mock("@/lib/neon/client", () => ({ authClient: { signOut: vi.fn() } }));

describe("SignOutButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authClient.signOut).mockResolvedValue({ data: null, error: null });
  });

  it("signs out through Neon Auth and redirects to login", async () => {
    await userEvent.setup().click(render(<SignOutButton />).getByRole("button", { name: "Sign out" }));
    expect(authClient.signOut).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith("/login");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<SignOutButton />);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
