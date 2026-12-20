import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { EagleLogo } from "@/components/ui/EagleLogo";
import { ContactForm } from "@/components/contact/ContactForm";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { LoginForm } from "@/components/dashboard/LoginForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => "/",
}));

describe("Eagle Technology UI components", () => {
  it("renders the official Eagle SVG logo with accessible label", () => {
    render(<EagleLogo />);
    expect(screen.getByRole("img", { name: "Eagle Technology logo" })).toBeInTheDocument();
  });

  it("renders the header with all primary links and Start a Project CTA", () => {
    render(<Header />);
    expect(screen.getByText("Eagle Technology")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Solutions" })).toHaveAttribute(
      "href",
      "/solutions"
    );
    expect(screen.getByRole("link", { name: /Start a Project/i })).toHaveAttribute(
      "href",
      "/contact"
    );
  });

  it("renders footer with slogan and explicit email placeholder", () => {
    render(<Footer />);
    expect(screen.getByText("See Further. Build Smarter.")).toBeInTheDocument();
    expect(screen.getByText(/hello@eagle-technology\.placeholder/i)).toBeInTheDocument();
  });

  it("validates empty submission in ContactForm without network call", () => {
    render(<ContactForm initialService="web" />);
    const select = screen.getByLabelText(/Service of Interest/i) as HTMLSelectElement;
    expect(select.value).toBe("web");

    fireEvent.click(screen.getByRole("button", { name: /Submit Inquiry/i }));
    expect(
      screen.getByText(/Please correct the highlighted fields/i)
    ).toBeInTheDocument();
  });

  it("renders SignUpForm with password confirmation, visibility toggles, and no leaked credentials", () => {
    render(<SignUpForm />);
    const passwordInput = screen.getByLabelText(/^Password$/i) as HTMLInputElement;
    const confirmInput = screen.getByLabelText(/^Confirm Password$/i) as HTMLInputElement;

    expect(passwordInput.type).toBe("password");
    expect(confirmInput.type).toBe("password");

    const togglePwd = screen.getByRole("button", { name: /Show password/i });
    const toggleConfirm = screen.getByRole("button", { name: /Show confirm password/i });

    fireEvent.click(togglePwd);
    expect(passwordInput.type).toBe("text");
    expect(screen.getByRole("button", { name: /Hide password/i })).toBeInTheDocument();

    fireEvent.click(toggleConfirm);
    expect(confirmInput.type).toBe("text");
    expect(screen.getByRole("button", { name: /Hide confirm password/i })).toBeInTheDocument();

    fireEvent.change(passwordInput, { target: { value: "StrongPass!2026" } });
    fireEvent.change(confirmInput, { target: { value: "MismatchPass!2026" } });
    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();

    fireEvent.change(confirmInput, { target: { value: "StrongPass!2026" } });
    expect(screen.getByText(/Passwords match/i)).toBeInTheDocument();

    expect(screen.queryByText(/Demo Pre-fill/i)).not.toBeInTheDocument();
  });

  it("renders LoginForm with accessible password visibility toggle", () => {
    render(<LoginForm sessionExpired={false} />);
    const passwordInput = screen.getByLabelText(/^Password$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    const togglePwd = screen.getByRole("button", { name: /Show password/i });
    fireEvent.click(togglePwd);
    expect(passwordInput.type).toBe("text");
    expect(screen.getByRole("button", { name: /Hide password/i })).toBeInTheDocument();
  });
});
