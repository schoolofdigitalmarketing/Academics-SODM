/**
 * The eleven AAFT schools on the Sector 16 campus.
 *
 * This is structure, not data: codes, display label, grouping and sort order.
 * The full names, and whether a school is still active, are editable on
 * /schools — they are set on create only, so re-running the setup script never
 * overwrites what a department has typed in.
 *
 * `scripts/setup-campus.ts` builds the School table from this list. The School
 * rows are what the Add/Edit user form offers when attaching a Dean or HOD to
 * a school.
 *
 * The `deckLabel` and `deckGroup` fields are vestigial here: they belonged to
 * the Director's Presentation, which now lives in the
 * Sec16AcademicsMonthlyReport platform. They are kept so the School table
 * schema and this list stay in step; nothing in this app reads them.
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
