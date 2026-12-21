import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * The schools a Dean/HOD can be attached to, in the Director's deck order.
 *
 * Inactive schools are left out of the picker: a school that has been retired
 * should not collect new deans. Someone already attached to one keeps that
 * attachment — the form shows whatever is stored.
 */
export function listActiveSchools() {
  return prisma.school.findMany({
    where: { isActive: true },
    orderBy: { deckOrder: "asc" },
    select: { id: true, code: true, name: true },
  });
}
