/**
 * The eleven AAFT schools the Director's deck covers, in the order they appear
 * in it.
 *
 * This is structure, not data: codes, the label printed on the red tag, the
 * deck group, and the slide order. The full names, and whether a school is
 * still active, are editable on /schools — they are set on create only, so a
 * reseed never overwrites what a department has typed in.
 *
 * SOC and SODA share `deckGroup`, which is what gives them one slide pair:
 * each still files its own report (the campus tables list them separately at
 * 321 and 28 students), and the shared slide sums the counts, unions the
 * faculty rows and blends the delivery bars.
 *
 * Both the demo seed (`prisma/seed-deck.ts`) and the production setup script
 * (`scripts/setup-campus.ts`) build the School table from this one list, so
 * the two can never drift apart.
 */
export type CampusSchool = {
  code: string;
  /** What prints on the red tag of the school's data slide. */
  deckLabel: string;
  /** Schools sharing a group share one slide pair. */
  deckGroup: string;
};

export const CAMPUS_SCHOOLS: CampusSchool[] = [
  { code: "SOA", deckLabel: "SOA", deckGroup: "SOA" },
  { code: "SOC", deckLabel: "SOC & SODA", deckGroup: "SOC_SODA" },
  { code: "SOM", deckLabel: "SOM", deckGroup: "SOM" },
  { code: "SOAPRE", deckLabel: "SOAPRE", deckGroup: "SOAPRE" },
  { code: "SOJMC", deckLabel: "SOJMC", deckGroup: "SOJMC" },
  { code: "AAFT ST", deckLabel: "AAFT ST", deckGroup: "AAFTST" },
  { code: "SODM", deckLabel: "SODM", deckGroup: "SODM" },
  { code: "SOP", deckLabel: "SOP", deckGroup: "SOP" },
  { code: "SODSAI", deckLabel: "SODSAI", deckGroup: "SODSAI" },
  { code: "SOFA", deckLabel: "SOFA", deckGroup: "SOFA" },
  // SODA sits last in the campus tables even though its slide pairs with SOC.
  { code: "SODA", deckLabel: "SOC & SODA", deckGroup: "SOC_SODA" },
];
