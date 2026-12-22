/**
 * Creates the eleven AAFT schools the Director's deck is built from.
 *
 * A freshly migrated database has no schools, so the Director's Presentation
 * has nothing to roll up and no dean can be attached to anything. This fixes
 * that, and nothing else: no accounts, no passwords, no demo month.
 *
 *   npm run setup-campus
 *
 * Against production, point it at Neon for the one command:
 *
 *   DATABASE_URL="<neon-pooled>" DIRECT_URL="<neon-direct>" npm run setup-campus
 *
 * Safe to re-run. School names are set on create only, so a school renamed on
 * /schools keeps that name.
 *
 * Do NOT run `npm run db:seed:deck` against production. That is the demo seed:
 * it creates a Director and ten dean accounts that all share one published
 * password, and fills September 2026 with invented figures. Make real accounts
 * from Users & access instead, once this script has run.
 */
import { PrismaClient } from "@prisma/client";

import { upsertCampusSchools } from "../src/lib/campus/campus-setup";

const prisma = new PrismaClient();

async function main() {
  const before = await prisma.school.count();
  const idByCode = await upsertCampusSchools(prisma);
  const after = await prisma.school.count();

  const schools = await prisma.school.findMany({
    orderBy: { deckOrder: "asc" },
    select: { code: true, name: true, deckLabel: true, isActive: true },
  });

  console.log(`\n${after} schools on the campus (${after - before} created):\n`);
  for (const school of schools) {
    const renamed = school.name === school.code ? "" : `  "${school.name}"`;
    const paired = school.deckLabel === school.code ? "" : `  → slide "${school.deckLabel}"`;
    const inactive = school.isActive ? "" : "  (inactive)";
    console.log(`  ${school.code.padEnd(8)}${renamed}${paired}${inactive}`);
  }

  console.log(`
Next:
  1. Create the Director from Users & access — role "Director", no school.
  2. Create each Dean/HOD with role "HOD / Admin" and their school set.
  3. Set the Director's name and upload the AAFT logo on Settings → Branding.
`);

  return idByCode.size;
}

main()
  .then(async (count) => {
    await prisma.$disconnect();
    process.exit(count === 11 ? 0 : 1);
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
