/**
 * Colours and type for the Director's monthly deck.
 *
 * Every hex below was sampled off the rendered source PDF with pdftoppm + PIL
 * rather than eyeballed, so the exported .pptx matches the Canva original the
 * department already uses.
 *
 * Values are stored WITHOUT a leading "#" because that is the form pptxgenjs
 * wants. Use `css()` for anything going into the browser.
 */
export const PALETTE = {
  /** Red panels, the title circle, the school tag, the presenter pill. */
  brandRed: "EB2728",
  /** Section headings, progress-bar fill, the student-strength columns. */
  brightRed: "FF0202",
  /** Previous-month series on both line charts. */
  redOrange: "FA2600",
  /** Lead segment of a progress bar; first gauge. */
  orange: "FF751F",
  amber: "FFA51F",
  lightAmber: "FFBD59",
  /** "Visiting" segment of the faculty donut. */
  gold: "FCBD27",
  /** "Lab Assistants" segment. */
  darkRed: "C62E32",
  /** "Teaching" segment. */
  pink: "FA4B73",
  /** The swipe behind the narrative headings. */
  coral: "FF5050",
  /** Narrative headings and body copy. */
  darkGreen: "004A40",
  /** The big serif student numeral, and axis labels. */
  inkNavy: "0F0F2E",
  black: "000000",
  white: "FFFFFF",
  /** Floating KPI cards on the title slide. */
  cardWhite: "FAFBFF",
  /** Gauge and chart cards on the school slides. */
  cardGrey: "F6F7FA",
  /** Unfilled half of the title card's assignment gauge. */
  gaugeTrack: "E3D7FA",
  gridLine: "D8DCE6",
  mutedInk: "5B6072",
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** `PALETTE.brandRed` -> `#EB2728`, for inline styles in the HTML preview. */
export function css(hex: string) {
  return `#${hex}`;
}

/**
 * Type.
 *
 * The families below are not a guess: `pdffonts` on the Director's own deck
 * lists exactly which font every run is set in, and the sizes come from the
 * text runs themselves. The source PDF is a 20in x 11.25in Canva export while a
 * PowerPoint 16:9 slide is 13.333in x 7.5in, so every size here is the PDF's
 * point size x 2/3.
 *
 * PowerPoint cannot embed fonts into a generated file — it stores the font
 * *name* and substitutes whatever is installed when the deck is opened. Georgia
 * and Comic Sans MS ship with Windows and with Office on a Mac, so those two
 * always land. The rest are free downloads, listed in REQUIRED_FONTS and shown
 * to the Director in the app.
 *
 * Two deliberate substitutions:
 *  - The original's tables are set in Canva Sans, which is Canva-only and
 *    cannot be installed. Poppins is the closest of the fonts already in the
 *    deck. (The original also sets its donut labels in Inter; this deck draws
 *    those counts in the legend instead, so Inter is not asked for at all.)
 *  - Weights are asked for with `bold` rather than by name ("Poppins
 *    ExtraBold"), because a partial Google Fonts install registers the heavier
 *    weights as separate families and the deck would fall back to Calibri.
 */
export const FONTS = {
  /** The big "Monthly Report" wordmark on every school slide. */
  wordmark: "League Spartan",
  /** Section headings, the school tag, the title headline. */
  display: "Poppins",
  /** Campus headings, the footer, the two productivity figures. */
  accent: "Comic Sans MS",
  /** Progress-bar labels, "TOTAL STUDENTS", the numeral, gauge captions. */
  serif: "Georgia",
  /** Narrative headings. */
  narrativeHeading: "Glacial Indifference",
  /** Narrative body copy and bullets. */
  narrativeBody: "Barlow",
  /** Title-slide KPI cards. */
  card: "DM Sans",
  /** Chart axes and table cells — Canva Sans in the original. */
  body: "Poppins",
} as const;

/**
 * Point sizes, by role. PowerPoint points, already converted from the PDF.
 * The HTML preview multiplies by 2 to get pixels in the 1920-wide frame.
 */
export const TYPE = {
  title: {
    headline: 40,
    subtitle: 16,
    pill: 12.7,
    logoText: 29,
    cardTitle: 8,
    cardValue: 12.4,
    cardPct: 15,
    cardNote: 6,
  },
  campus: {
    heading: 27.3,
    headingRight: 26,
    footer: 19.3,
    legend: 9.3,
    axis: 9.3,
    columnAxis: 13.4,
    columnLabel: 13,
    table: 7.5,
  },
  data: {
    wordmark: 50,
    tag: 20.5,
    sectionHeading: 20,
    facultyHeading: 21.7,
    barLabel: 9.3,
    barPct: 8,
    totalLabel: 12,
    totalValue: 28,
    gaugeCaption: 8.3,
    chartAxis: 5.7,
    chartHeader: 5.7,
    productivityPct: 9.3,
    legend: 9.3,
    /** The faculty table, which the original sets as small as 5pt. */
    table: 6,
    tableTight: 5,
    notice: 14,
  },
  narrative: {
    focusHeading: 30.7,
    wipHeading: 27.3,
    panelHeading: 22,
    body: 14,
    wipBody: 14.7,
    panelBody: 13.3,
  },
} as const;

/** px in the 1920-wide preview frame for a point size above. */
export const px = (points: number) => points * 2;

/**
 * What the app tells the Director to install. Georgia and Comic Sans MS are
 * left off: they are already on every Windows and Office-for-Mac machine.
 */
export const REQUIRED_FONTS = [
  { name: "Poppins", source: "Google Fonts" },
  { name: "League Spartan", source: "Google Fonts" },
  { name: "DM Sans", source: "Google Fonts" },
  { name: "Barlow", source: "Google Fonts" },
  { name: "Glacial Indifference", source: "free download — used for the narrative headings" },
] as const;

/** CSS stacks for the on-screen preview, where we can fall back gracefully. */
export const FONT_STACKS = {
  wordmark: `"League Spartan", "Poppins", "Segoe UI", system-ui, sans-serif`,
  display: `"Poppins", "Segoe UI", system-ui, sans-serif`,
  accent: `"Comic Sans MS", "Comic Neue", "Chalkboard SE", cursive`,
  serif: `Georgia, "Times New Roman", serif`,
  narrativeHeading: `"Glacial Indifference", "Poppins", "Segoe UI", system-ui, sans-serif`,
  narrativeBody: `"Barlow", "Segoe UI", system-ui, sans-serif`,
  card: `"DM Sans", "Segoe UI", system-ui, sans-serif`,
  body: `"Poppins", "Segoe UI", system-ui, sans-serif`,
} as const;
