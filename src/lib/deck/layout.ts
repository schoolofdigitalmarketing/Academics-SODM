import { TYPE } from "./theme";

/**
 * Slide geometry, in one place, for both renderers.
 *
 * Everything is expressed in a 1920x1080 reference frame — the size the source
 * deck was designed at. A PowerPoint 16:9 slide is 13.333in x 7.5in, so the
 * conversion is exactly **144 px to the inch**: the .pptx builder divides by
 * 144, the HTML preview uses the numbers as-is. One set of coordinates, two
 * renderers, no drift.
 *
 * The numbers are read out of the source PDF itself — pdfplumber gives the
 * exact box of every rectangle and the exact origin of every text run — and
 * scaled by 1920/1440, the ratio between the Canva export and this frame.
 * Nothing here is eyeballed.
 */

export const SLIDE_W = 1920;
export const SLIDE_H = 1080;

/** 1920px / 13.333in. */
export const PX_PER_INCH = 144;

/** px -> inches, for pptxgenjs. */
export const inch = (px: number) => px / PX_PER_INCH;

/** px -> points, for pptxgenjs font sizes (1920px == 960pt across). */
export const pt = (px: number) => px / 2;

export type Box = { x: number; y: number; w: number; h: number };

/** Convert a px box to the inches object pptxgenjs expects. */
export function toInches(box: Box) {
  return { x: inch(box.x), y: inch(box.y), w: inch(box.w), h: inch(box.h) };
}

// ---------------------------------------------------------------------------
// Slide 1 — title
// ---------------------------------------------------------------------------

export const TITLE = {
  logo: { x: 32, y: 92, w: 220, h: 72 },
  /** Falls back to a text mark when no logo has been uploaded. */
  logoText: { x: 30, y: 84, w: 300, h: 80 },
  headline: { x: 108, y: 418, w: 720, h: 104 },
  subtitle: { x: 108, y: 516, w: 640, h: 48 },
  /** Rounded "Presented By : …" pill. */
  pill: { x: 170, y: 579, w: 511, h: 92 },
  /**
   * The brand circle. It is far bigger than the slide and mostly off the right
   * edge — this is its true box in the source deck, not a disc tucked into the
   * corner, and the curve only reads correctly at this radius.
   */
  circle: { x: 948, y: -472, w: 1320, h: 1320 },
  /** Floating KPI cards over the circle, in two columns. */
  cards: {
    attendance: { x: 1474, y: -58, w: 326, h: 195 },
    facultyDonut: { x: 1064, y: 62, w: 326, h: 308 },
    assignment: { x: 1474, y: 222, w: 326, h: 308 },
    facultyStrength: { x: 1064, y: 454, w: 326, h: 308 },
    studentStrength: { x: 1474, y: 615, w: 326, h: 408 },
    /** Runs off the bottom edge, as in the original. */
    attendanceData: { x: 1064, y: 847, w: 326, h: 418 },
  },
} as const;

// ---------------------------------------------------------------------------
// Slide 2 — campus overview
// ---------------------------------------------------------------------------

export const CAMPUS = {
  /** Full-height red band behind the left heading. */
  leftTab: { x: 180, y: 0, w: 440, h: 1080 },
  leftTitle: { x: 200, y: 96, w: 420, h: 80 },
  leftCard: { x: 36, y: 214, w: 956, h: 772 },
  leftChart: { x: 56, y: 226, w: 916, h: 728 },
  leftTable: { x: 420, y: 500, w: 316, h: 330 },

  rightCard: { x: 1013, y: 18, w: 879, h: 1051 },
  rightTitle: { x: 1033, y: 66, w: 839, h: 80 },
  rightChart: { x: 1055, y: 162, w: 816, h: 740 },
  rightTable: { x: 1552, y: 196, w: 320, h: 420 },
  footer: { x: 1013, y: 976, w: 879, h: 56 },
} as const;

// ---------------------------------------------------------------------------
// Slides 3,5,7… — school data
// ---------------------------------------------------------------------------

export const DATA = {
  wordmark: { x: 520, y: 34, w: 880, h: 116 },
  /** Red tag carrying the school code. */
  tag: { x: 1102, y: 140, w: 275, h: 47 },

  deliveryHeading: { x: 14, y: 140, w: 420, h: 56 },
  deliveryCard: { x: 40, y: 126, w: 387, h: 545 },

  /** Four progress bars. Orange fill = pct of `bar.w`; red is the track. */
  bar: { x: 81, w: 256, h: 23 },
  barRows: [267, 364, 462, 560] as const,
  barLabelDy: -32,
  barPctDx: 269,

  totalStudentsCard: { x: 62, y: 688, w: 387, h: 278 },
  totalStudentsLabel: { x: 62, y: 782, w: 387, h: 36 },
  totalStudentsValue: { x: 62, y: 822, w: 387, h: 66 },
  totalStudentsPill: { x: 120, y: 914, w: 268, h: 28 },

  chartCard: { x: 500, y: 212, w: 900, h: 474 },
  /** "83%  Aug Productivity" / "88%  Sept Productivity", stacked as a pair. */
  legendPct: { x: 860, y: 180, w: 140, h: 26 },
  legendLabel: { x: 836, y: 203, w: 190, h: 22 },
  legendGap: 140,
  chart: { x: 467, y: 222, w: 1034, h: 450 },
  /** The productivity table sits over the chart, as in the original. */
  chartTable: { x: 567, y: 384, w: 826, h: 150 },
  /** The source table runs very tight: ~12px a row. */
  chartTableRowH: 12,

  /** Degree / Diploma / Certificate gauges. */
  gaugeCards: [
    { x: 570, y: 721, w: 257, h: 287 },
    { x: 860, y: 721, w: 257, h: 287 },
    { x: 1150, y: 721, w: 257, h: 287 },
  ] as const,
  /** The half-ring inside a card: exactly twice as wide as it is tall. */
  gaugeArc: { dx: 38, dy: 67, w: 181, h: 90 },
  gaugeCaption: { dx: 10, dy: 190, w: 237, h: 60 },

  facultyCard: { x: 1469, y: 68, w: 451, h: 864 },
  facultyHeading: { x: 1540, y: 182, w: 380, h: 56 },
  donut: { x: 1556, y: 218, w: 279, h: 361 },
  legend: { x: 1580, y: 624, w: 330, h: 190 },
  legendRowH: 67,
} as const;

// ---------------------------------------------------------------------------
// Slides 4,6,8… — school narrative
// ---------------------------------------------------------------------------

export const NARRATIVE = {
  /** The red panel starts here and runs to the right edge, full bleed. */
  panel: { x: 1166, y: 0, w: SLIDE_W - 1166, h: SLIDE_H },

  focusHeading: { x: 116, y: 28, w: 1000, h: 140 },
  /** Coral swipe behind the tail of the heading. */
  focusSwipe: { x: 307, y: 105, w: 343, h: 55 },
  focusBody: { x: 118, y: 200, w: 980, h: 320 },

  wipHeading: { x: 124, y: 576, w: 700, h: 70 },
  wipSwipe: { x: 324, y: 583, w: 343, h: 55 },
  wipBody: { x: 160, y: 654, w: 960, h: 360 },

  challengesHeading: { x: 1248, y: 38, w: 600, h: 60 },
  challengesBody: { x: 1246, y: 124, w: 630, h: 380 },
  rule: { x: 1282, y: 500, w: 560, h: 2 },
  suggestionsHeading: { x: 1248, y: 521, w: 600, h: 60 },
  suggestionsBody: { x: 1252, y: 592, w: 630, h: 420 },

  /** Dotted grid, top-left. */
  dots: { x: 24, y: 150, cols: 4, rows: 4, gap: 22, r: 4 },
} as const;

/**
 * Size for the red school tag.
 *
 * Measured from the source: the tag block is 206.3pt wide on every data slide
 * and "SOC & SODA" prints at 30.7pt across 192.1pt, i.e. Poppins Bold caps run
 * about 0.63em. This frame's block is DATA.tag.w px, i.e. half that in points,
 * so the longest real label lands at 20.5pt with a hair to spare. A longer label
 * typed into deckLabel on /schools shrinks rather than spilling out of the block.
 */
export function tagSize(label: string) {
  const budget = (DATA.tag.w / 2 - 6) / (0.63 * Math.max(1, label.length));
  return Math.min(TYPE.data.tag, Math.round(budget * 10) / 10);
}
