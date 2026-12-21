import type { PrismaClient } from "@prisma/client";

import { CAMPUS_SCHOOLS } from "./schools";

/**
 * Creates the eleven schools the Director's deck is built from, and returns
 * their ids keyed by code.
 *
 * Idempotent: it upserts, so running it twice is harmless and running it
 * against a campus already in use changes nothing a department has typed in.
 * `name` is set on create only — a school renamed to "School of Animation" on
 * /schools keeps that name forever after. `deckLabel`, `deckGroup` and
 * `deckOrder` are refreshed, because those belong to the deck's structure
 * rather than to the department.
 *
 * Used by the demo seed and by `scripts/setup-campus.ts`, which is how a fresh
 * production database gets its schools.
 */
export async function upsertCampusSchools(prisma: PrismaClient) {
  const idByCode = new Map<string, string>();

  for (const [index, spec] of CAMPUS_SCHOOLS.entries()) {
    const school = await prisma.school.upsert({
      where: { code: spec.code },
      create: {
        code: spec.code,
        name: spec.code,
        deckLabel: spec.deckLabel,
        deckGroup: spec.deckGroup,
        deckOrder: index,
      },
      update: { deckLabel: spec.deckLabel, deckGroup: spec.deckGroup, deckOrder: index },
    });
    idByCode.set(spec.code, school.id);
  }

  return idByCode;
}
