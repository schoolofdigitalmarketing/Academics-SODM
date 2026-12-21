import { TITLE } from "@/lib/deck/layout";
import { FONTS, PALETTE, TYPE } from "@/lib/deck/theme";
import type { DeckData } from "@/lib/deck/types";

import { type Slide, donut, ellipse, gauge, progressBar, roundRect, text } from "./primitives";

/**
 * Slide 1 — the cover.
 *
 * The brand circle is far larger than the slide and mostly off the right edge;
 * white KPI cards float over it in two columns, two of them deliberately
 * cropped by the slide edges, exactly as in the source deck.
 */
export function addTitleSlide(slide: Slide, deck: DeckData) {
  slide.background = { color: PALETTE.white };

  ellipse(slide, TITLE.circle, PALETTE.brandRed);

  if (deck.logo) {
    // Width and height are given explicitly so pptxgenjs never has to sniff the
    // image to lay it out.
    slide.addImage({
      data: `data:${deck.logo.mimeType};base64,${deck.logo.base64}`,
      x: TITLE.logo.x / 144,
      y: TITLE.logo.y / 144,
      w: TITLE.logo.w / 144,
      h: TITLE.logo.h / 144,
      sizing: { type: "contain", w: TITLE.logo.w / 144, h: TITLE.logo.h / 144 },
    });
  } else {
    text(slide, "AAFT", TITLE.logoText, {
      size: TYPE.title.logoText,
      bold: true,
      color: PALETTE.brandRed,
      font: FONTS.display,
      charSpacing: 1,
    });
  }

  text(slide, "Monthly Report", TITLE.headline, {
    size: TYPE.title.headline,
    bold: true,
    color: PALETTE.brandRed,
    font: FONTS.display,
    valign: "middle",
  });

  text(slide, deck.periodLabel, TITLE.subtitle, {
    size: TYPE.title.subtitle,
    color: PALETTE.mutedInk,
    font: FONTS.card,
    align: "center",
  });

  roundRect(slide, TITLE.pill, PALETTE.brandRed, 0.5);
  text(slide, `Presented By : ${deck.directorName}`, TITLE.pill, {
    size: TYPE.title.pill,
    bold: true,
    color: PALETTE.white,
    font: FONTS.card,
    align: "center",
    valign: "middle",
  });

  addKpiCards(slide, deck);
}

/**
 * The floating cards.
 *
 * The source deck's cards are a Canva template that was never re-typed — its
 * student total still reads 2617 against a campus of 2647 — so these carry the
 * month's real figures instead of reproducing stale ones.
 */
function addKpiCards(slide: Slide, deck: DeckData) {
  const c = TITLE.cards;
  const faculty = deck.schools.reduce(
    (acc, s) => ({
      teaching: acc.teaching + s.faculty.teaching,
      lab: acc.lab + s.faculty.labAssistants,
      visiting: acc.visiting + s.faculty.visiting,
    }),
    { teaching: 0, lab: 0, visiting: 0 },
  );
  const facultyTotal = faculty.teaching + faculty.lab + faculty.visiting;
  const assignmentAvg = average(deck.schools.map((s) => s.delivery.assignmentPct));

  const title = (label: string, box: { x: number; y: number; w: number }, dy: number) =>
    text(slide, label, { x: box.x + 22, y: box.y + dy, w: box.w - 44, h: 28 }, {
      size: TYPE.title.cardTitle,
      bold: true,
      color: PALETTE.inkNavy,
      font: FONTS.card,
    });

  const value = (
    content: string,
    box: { x: number; y: number; w: number },
    dy: number,
    size: number = TYPE.title.cardValue,
  ) =>
    text(slide, content, { x: box.x + 22, y: box.y + dy, w: box.w - 44, h: 40 }, {
      size,
      bold: true,
      color: PALETTE.brightRed,
      font: FONTS.card,
    });

  // Campus attendance, cropped by the top edge.
  card(slide, c.attendance);
  title("Attendance", c.attendance, 70);
  value(`${deck.campusAttendancePct}%`, c.attendance, 104, TYPE.title.cardPct);
  text(slide, "from last month", { x: c.attendance.x + 22, y: c.attendance.y + 152, w: 240, h: 24 }, {
    size: TYPE.title.cardNote,
    color: PALETTE.mutedInk,
    font: FONTS.card,
  });

  // Faculty mix.
  card(slide, c.facultyDonut);
  title("Faculty Strength", c.facultyDonut, 16);
  donut(
    slide,
    { x: c.facultyDonut.x + 48, y: c.facultyDonut.y + 50, w: 230, h: 230 },
    ["Teaching", "Lab Assistants", "Visiting"],
    [faculty.teaching, faculty.lab, faculty.visiting],
    [PALETTE.brightRed, PALETTE.darkRed, PALETTE.gold],
  );

  // Campus assignment completion.
  card(slide, c.assignment);
  title("Assignment", c.assignment, 18);
  gauge(
    slide,
    { x: c.assignment.x + 70, y: c.assignment.y + 62, w: 186, h: 93 },
    assignmentAvg,
    PALETTE.brightRed,
    "fill",
  );
  text(
    slide,
    `${assignmentAvg}%`,
    { x: c.assignment.x, y: c.assignment.y + 118, w: c.assignment.w, h: 40 },
    {
      size: TYPE.title.cardPct,
      bold: true,
      color: PALETTE.inkNavy,
      font: FONTS.card,
      align: "center",
    },
  );

  // Faculty headcount.
  card(slide, c.facultyStrength);
  title("Faculty Strength", c.facultyStrength, 20);
  value(String(facultyTotal), c.facultyStrength, 52);
  // The original fills the rest of this card with two icon-and-bar rows whose
  // numbers are template placeholders. Three real rows go in their place, one
  // per category, each bar sized to its share and coloured to match the donut
  // in the card above it.
  const breakdown: Array<[string, number, string]> = [
    ["Teaching", faculty.teaching, PALETTE.brightRed],
    ["Lab Assistants", faculty.lab, PALETTE.darkRed],
    ["Visiting", faculty.visiting, PALETTE.gold],
  ];
  breakdown.forEach(([label, count, color], index) => {
    const top = c.facultyStrength.y + 134 + index * 58;
    const left = c.facultyStrength.x + 22;
    const width = c.facultyStrength.w - 44;
    text(slide, label, { x: left, y: top, w: width - 60, h: 24 }, {
      size: TYPE.title.cardNote,
      color: PALETTE.mutedInk,
      font: FONTS.card,
      valign: "middle",
    });
    text(slide, String(count), { x: left + width - 60, y: top, w: 60, h: 24 }, {
      size: TYPE.title.cardNote,
      bold: true,
      color: PALETTE.inkNavy,
      font: FONTS.card,
      align: "right",
      valign: "middle",
    });
    const track = { x: left, y: top + 26, w: width, h: 10 };
    roundRect(slide, track, PALETTE.gridLine, 0.5);
    const share = facultyTotal > 0 ? count / facultyTotal : 0;
    if (share > 0) {
      roundRect(slide, { ...track, w: Math.max(12, track.w * share) }, color, 0.5);
    }
  });

  // Campus student strength.
  card(slide, c.studentStrength);
  title("Student Strength", c.studentStrength, 16);
  value(String(deck.campusTotalStudents), c.studentStrength, 48);
  donut(
    slide,
    { x: c.studentStrength.x + 48, y: c.studentStrength.y + 110, w: 230, h: 230 },
    deck.campusRows.map((r) => r.schoolCode),
    deck.campusRows.map((r) => r.totalStudents),
    [
      PALETTE.brightRed,
      PALETTE.gold,
      PALETTE.darkRed,
      PALETTE.orange,
      PALETTE.amber,
      PALETTE.pink,
      PALETTE.lightAmber,
      PALETTE.redOrange,
      PALETTE.brandRed,
      PALETTE.coral,
      PALETTE.inkNavy,
    ],
  );

  // Attendance against the campus target, cropped by the bottom edge.
  card(slide, c.attendanceData);
  title("Attendance Report Data", c.attendanceData, 20);
  value(`>${deck.campusAttendancePct}%`, c.attendanceData, 80);
  progressBar(
    slide,
    { x: c.attendanceData.x + 22, y: c.attendanceData.y + 140, w: c.attendanceData.w - 44, h: 22 },
    deck.campusAttendancePct,
    { label: "", labelDy: -30, pctDx: 9999 },
  );
}

function card(slide: Slide, box: { x: number; y: number; w: number; h: number }) {
  roundRect(slide, box, PALETTE.cardWhite, 0.06, {
    shadow: { type: "outer", color: "9AA2B5", blur: 12, offset: 3, angle: 90, opacity: 0.35 },
  });
}

function average(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export { average };
