import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MobileMenu } from "./mobile-menu";

const props = {
  links: [
    { href: "/contact", label: "Contact" },
    { href: "/commercial", label: "For businesses" },
  ],
  phone: "07000 000000",
  phoneHref: "tel:07000000000",
  email: "hi@example.com",
  emailHref: "mailto:hi@example.com",
  logo: <span>Logo</span>,
};

describe("MobileMenu", () => {
  it("starts closed and opens from the menu button", async () => {
    const user = userEvent.setup();
    render(<MobileMenu {...props} />);
    const open = screen.getByRole("button", { name: "Open menu" });
    expect(open).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("mobile-menu-panel")).toHaveAttribute("aria-hidden", "true");

    await user.click(open);
    expect(open).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("mobile-menu-panel")).toHaveAttribute("aria-hidden", "false");
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("closes on Escape and restores page scrolling", async () => {
    const user = userEvent.setup();
    render(<MobileMenu {...props} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("");
  });

  it("closes when a link is followed", async () => {
    const user = userEvent.setup();
    render(<MobileMenu {...props} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const link = screen.getByRole("link", { name: /Contact/ });
    expect(link).toHaveAttribute("href", "/contact");
    await user.click(link);
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
