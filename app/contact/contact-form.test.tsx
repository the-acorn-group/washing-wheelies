import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const submit = vi.hoisted(() => vi.fn());
vi.mock("./actions", () => ({ submitContact: submit }));

import { ContactForm } from "./contact-form";

beforeEach(() => submit.mockReset());

describe("ContactForm", () => {
  it("renders the fields with required ones flagged", () => {
    render(<ContactForm />);
    expect(screen.getByLabelText("Your name")).toBeRequired();
    expect(screen.getByLabelText("Email")).toBeRequired();
    expect(screen.getByLabelText(/Phone/)).not.toBeRequired();
    expect(screen.getByLabelText(/What's it about/)).toBeRequired();
    expect(screen.getByLabelText("Message")).toBeRequired();
  });

  it("shows field-level errors returned by the action", async () => {
    submit.mockResolvedValue({ fieldErrors: { email: ["That doesn't look like an email address."] } });
    const user = userEvent.setup();
    const { container } = render(<ContactForm />);

    // Submit the form directly: the browser's own required-field checks are
    // covered by the e2e suite, here we want the server-side error rendering.
    container.querySelector("form")!.noValidate = true;
    await user.click(screen.getByRole("button", { name: /Send message/ }));

    expect(await screen.findByText("That doesn't look like an email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(submit).toHaveBeenCalledOnce();
  });

  it("shows a form-level error with the fallback email address", async () => {
    submit.mockResolvedValue({ error: "send-failed" });
    const user = userEvent.setup();
    const { container } = render(<ContactForm />);
    container.querySelector("form")!.noValidate = true;
    await user.click(screen.getByRole("button", { name: /Send message/ }));

    expect(await screen.findByText(/Something went wrong sending your message/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /washingwheelies\.co\.uk/ })).toHaveAttribute("href", expect.stringMatching(/^mailto:/));
  });
});
