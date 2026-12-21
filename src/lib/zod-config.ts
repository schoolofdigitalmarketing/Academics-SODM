import { z } from "zod";

/**
 * Restores zod 3's wording for a missing field.
 *
 * Every form error the user sees comes from `issues[0].message`. Zod 4 changed
 * the default for a missing value from "Required" to "Invalid input: expected
 * string, received undefined", which is a developer's sentence, not a dean's.
 * Schemas that pass their own message are untouched — an explicit message still
 * wins over this one.
 *
 * This has to run before anything parses, so it lives in its own module that
 * `forms.ts` and the sign-in action both import rather than in either of them.
 */
z.config({
  customError: (issue) =>
    issue.code === "invalid_type" && issue.input === undefined ? "Required" : undefined,
});
