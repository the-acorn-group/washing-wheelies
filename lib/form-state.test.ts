// @vitest-environment node
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { optionalText, parseForm, trimmed } from "./form-state";

const schema = z.object({
  name: trimmed.min(1, "Name required"),
  email: trimmed.pipe(z.email("Bad email")),
  notes: optionalText("none"),
});

function form(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

describe("parseForm", () => {
  it("returns trimmed, parsed data on success", () => {
    const result = parseForm(schema, form({ name: "  Ada ", email: " ada@example.com ", notes: " hi " }));
    expect(result).toEqual({ ok: true, data: { name: "Ada", email: "ada@example.com", notes: "hi" } });
  });

  it("keys field errors by input name", () => {
    const result = parseForm(schema, form({ name: "   ", email: "nope" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors).toEqual({
        name: ["Name required"],
        email: ["Bad email"],
      });
    }
  });

  it("treats a missing optional field as the fallback", () => {
    const result = parseForm(schema, form({ name: "Ada", email: "ada@example.com" }));
    expect(result.ok && result.data.notes).toBe("none");
  });
});
