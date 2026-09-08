import { z } from "zod";

// Shared plumbing for the public forms. Each form is a client component driven
// by React's useActionState, and each server action validates with Zod and
// either redirects (the PRG path) or returns one of these states, which the
// form renders as field-level and form-level errors.

export type FormState = {
  /** Per-field validation messages, keyed by input name. */
  fieldErrors?: Record<string, string[] | undefined>;
  /** Whole-form failure (a thrown handler, a stale draft, and so on). */
  error?: string;
};

export const EMPTY_FORM_STATE: FormState = {};

export const trimmed = z.string().trim();

/**
 * An optional text field from a form.
 *
 * A blank input arrives as "" and a missing one as null, and plain
 * `z.string().optional()` only forgives `undefined`. Accept all three and fold
 * them onto the fallback, so leaving an optional box empty can never bounce
 * the whole submission.
 */
export const optionalText = (fallback = "") =>
  trimmed.nullish().transform((value) => value ?? fallback);

/**
 * Validate a submitted FormData against a schema. Returns the parsed data, or
 * a FormState carrying the field errors for the form to re-render with.
 */
export function parseForm<T extends z.ZodType>(
  schema: T,
  formData: FormData,
): { ok: true; data: z.output<T> } | { ok: false; state: FormState } {
  const result = schema.safeParse(Object.fromEntries(formData));
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (!key) continue;
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, state: { fieldErrors } };
}
