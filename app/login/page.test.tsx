import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "./page";
import { authClient } from "@/lib/neon/client";

const mocks = vi.hoisted(() => ({
  push: vi.fn(), refresh: vi.fn(), signIn: vi.fn(), signUp: vi.fn(),
}));
let mockSearchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
  useSearchParams: () => mockSearchParams,
}));
vi.mock("@/lib/neon/client", () => ({
  authClient: { signIn: { email: mocks.signIn }, signUp: { email: mocks.signUp } },
}));

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    mocks.signIn.mockResolvedValue({ data: {}, error: null });
    mocks.signUp.mockResolvedValue({ data: { token: null }, error: null });
  });

  it("defaults to sign-in mode", () => {
    render(<LoginPage />);
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("signs in using Neon Auth", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "a-long-password-123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(authClient.signIn.email).toHaveBeenCalledWith({ email: "new@example.com", password: "a-long-password-123" });
    expect(mocks.push).toHaveBeenCalledWith("/");
  });

  it("creates a Neon Auth account and explains email verification", async () => {
    mockSearchParams = new URLSearchParams({ mode: "sign-up" });
    const user = userEvent.setup();
    render(<LoginPage />);
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "a-long-password-123");
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    expect(authClient.signUp.email).toHaveBeenCalledWith({ email: "new@example.com", password: "a-long-password-123", name: "new" });
    expect(await screen.findByText(/Check your email to confirm/)).toBeInTheDocument();
  });
});
