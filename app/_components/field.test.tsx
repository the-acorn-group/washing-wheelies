import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "./field";

describe("Field", () => {
  it("labels the input and marks optional fields", () => {
    render(<Field id="phone" name="phone" label="Phone" />);
    expect(screen.getByLabelText(/Phone/)).toHaveAttribute("name", "phone");
    expect(screen.getByText("(optional)")).toBeInTheDocument();
  });

  it("does not mark required fields optional", () => {
    render(<Field id="name" name="name" label="Name" required />);
    expect(screen.queryByText("(optional)")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeRequired();
  });

  it("wires an error message to the input for assistive tech", () => {
    render(<Field id="email" name="email" label="Email" required error="Bad email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Bad email");
  });

  it("shows the hint only while there is no error", () => {
    const { rerender } = render(<Field id="a" name="a" label="A" hint="Helpful" />);
    expect(screen.getByText("Helpful")).toBeInTheDocument();
    rerender(<Field id="a" name="a" label="A" hint="Helpful" error="Nope" />);
    expect(screen.queryByText("Helpful")).not.toBeInTheDocument();
  });
});
