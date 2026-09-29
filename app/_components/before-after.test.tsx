import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BeforeAfter } from "./before-after";

describe("BeforeAfter", () => {
  it("describes both images and starts at the halfway point", () => {
    render(<BeforeAfter before="/b.jpg" after="/a.jpg" alt="a bin" />);
    expect(screen.getByAltText("After, a bin")).toHaveAttribute("src", "/a.jpg");
    expect(screen.getByAltText("Before, a bin")).toHaveStyle({ clipPath: "inset(0 50% 0 0)" });
  });

  it("reveals more of the before image as the slider moves", () => {
    render(<BeforeAfter before="/b.jpg" after="/a.jpg" alt="a bin" />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "80" } });
    expect(screen.getByAltText("Before, a bin")).toHaveStyle({ clipPath: "inset(0 20% 0 0)" });
  });
});
