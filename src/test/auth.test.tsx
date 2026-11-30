import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), signUp: vi.fn(), signInWithPassword: vi.fn() }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...await importOriginal<typeof import("@tanstack/react-router")>(),
  useNavigate: () => mocks.navigate,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signUp: mocks.signUp, signInWithPassword: mocks.signInWithPassword } },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { AuthPage } from "@/routes/auth";

function submitAccount() {
  fireEvent.click(screen.getByRole("button", { name: "Need an account? Create one" }));
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "staff@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "test-password-123" } });
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

describe("Immediate email signup", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("opens the protected admin access check immediately when signup returns a session", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: { user: { id: "normal-user" } } }, error: null });
    render(<AuthPage />);
    submitAccount();
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/admin" }));
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: "staff@example.com", password: "test-password-123",
      options: { emailRedirectTo: window.location.origin + "/auth" },
    });
  });

  it("does not enter the protected page without a signup session", async () => {
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    render(<AuthPage />);
    submitAccount();
    await waitFor(() => expect(screen.getByRole("button", { name: "Create account" })).not.toBeDisabled());
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});