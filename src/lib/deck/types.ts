/**
 * The shape the deck renderers consume.
 *
 * Deliberately plain data, with no Prisma types in sight: the .pptx builder and
 * the HTML preview both take a `DeckData`, which means either can be exercised
 * from a fixture without a database.
 */

export type DeliveryMetrics = {
  syllabusCoveragePct: number;
  assignmentPct: number;
  attendancePct: number;
  internalAssessmentPct: number;
};

export type ProductivityRow = {
  facultyName: string;
  designation: string;
  /** School code, shown in the table so a shared slide stays legible. */
  schoolCode: string;
  previousPct: number;
  currentPct: number;
};

export type SchoolSlide = {
  deckGroup: string;
  /** What prints on the red tag: "SOA", or "SOC & SODA" for a shared slide. */
  tagLabel: string;
  memberCodes: string[];

  /** False when no school in the group filed a report for this month. */
  submitted: boolean;
  /** Codes in the group that have not filed, named on the slide when partial. */
  missingCodes: string[];

  delivery: DeliveryMetrics;
  /** True when `delivery` is a weighted mean rather than a single submission. */
  deliveryIsBlended: boolean;

  students: {
    total: number;
    /** "154", or "321+28" when a slide covers more than one school. */
    totalDisplay: string;
    degree: number;
    diploma: number;
    certificate: number;
  };

  faculty: { teaching: number; labAssistants: number; visiting: number };

  productivity: ProductivityRow[];
  productivityAverage: { previous: number; current: number };

  narrative: {
    focusAreas: string;
    workInProgress: string[];
    challenges: string[];
    suggestions: string[];
  };
};

export type CampusRow = {
  schoolCode: string;
  previousAttendancePct: number;
  attendancePct: number;
  totalStudents: number;
};

export type DeckLogo = {
  /** Base64 payload, no data: prefix. */
  base64: string;
  mimeType: string;
};

export type DeckData = {
  periodYear: number;
  periodMonth: number;
  /** "Sept 2026" — the title slide subtitle. */
  periodLabel: string;
  /** Short month names used as the two chart series: "Aug" and "Sept". */
  previousLabel: string;
  currentLabel: string;

  directorName: string;
  campusLabel: string;
  logo: DeckLogo | null;

  campusRows: CampusRow[];
  campusAttendancePct: number;
  campusTotalStudents: number;

  schools: SchoolSlide[];
};

/** Slide count the deck should produce: title + campus + a pair per group. */
export function expectedSlideCount(deck: DeckData) {
  return 2 + deck.schools.length * 2;
}
