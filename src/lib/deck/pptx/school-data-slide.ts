import { DATA, tagSize } from "@/lib/deck/layout";
import { FONTS, PALETTE, TYPE } from "@/lib/deck/theme";
import type { DeckData, SchoolSlide } from "@/lib/deck/types";

import {
  type Slide,
  donut,
  gauge,
  lineChart,
  progressBar,
  rect,
  redHeaderTable,
  roundRect,
  text,
} from "./primitives";

const BAR_LABELS = ["Syllabus Coverage", "Assignment", "Attendance", "Internal Assessment"];

/** Slides 3, 5, 7 … — one per school group. */
export function addSchoolDataSlide(slide: Slide, school: SchoolSlide, deck: DeckData) {
  slide.background = { color: PALETTE.white };

  text(slide, "Monthly Report", DATA.wordmark, {
    size: TYPE.data.wordmark,
    bold: true,
    color: PALETTE.black,
    font: FONTS.wordmark,
    align: "center",
    valign: "middle",
  });

  rect(slide, DATA.tag, PALETTE.redOrange);
  text(slide, school.tagLabel, DATA.tag, {
    size: tagSize(school.tagLabel),
    bold: true,
    color: PALETTE.white,
    font: FONTS.display,
    align: "center",
    valign: "middle",
    // The source's tag is one fixed block on every slide and the longest real
    // label, "SOC & SODA", fits it with a couple of points to spare. That is
    // too little for pptxgenjs's default 0.05in inset, which pushed the label
    // onto a second line and over the wordmark, so the inset goes and wrapping
    // is turned off. tagSize() then guards a longer label typed on /schools.
    margin: 0,
    wrap: false,
  });

  if (!school.submitted) {
    addAwaitingNotice(slide, school);
    return;
  }

  addAcademicDelivery(slide, school);
  addTotalStudents(slide, school);
  addProductivity(slide, school, deck);
  addGauges(slide, school);
  addFacultyDetails(slide, school);
}

function addAcademicDelivery(slide: Slide, school: SchoolSlide) {
  roundRect(slide, DATA.deliveryCard, PALETTE.white, 0.02, {
    shadow: { type: "outer", color: "C3C8D4", blur: 14, offset: 4, angle: 90, opacity: 0.45 },
  });

  text(slide, "Academic Delivery", DATA.deliveryHeading, {
    size: TYPE.data.sectionHeading,
    bold: true,
    color: PALETTE.brightRed,
    font: FONTS.display,
    align: "center",
    underline: true,
  });

  const values = [
    school.delivery.syllabusCoveragePct,
    school.delivery.assignmentPct,
    school.delivery.attendancePct,
    school.delivery.internalAssessmentPct,
  ];

  DATA.barRows.forEach((y, i) => {
    progressBar(slide, { x: DATA.bar.x, y, w: DATA.bar.w, h: DATA.bar.h }, values[i], {
      label: BAR_LABELS[i],
      labelDy: DATA.barLabelDy,
      pctDx: DATA.barPctDx,
    });
  });

  if (school.deliveryIsBlended) {
    text(
      slide,
      `Weighted across ${school.memberCodes.join(" + ")}`,
      {
        x: DATA.deliveryCard.x,
        y: DATA.deliveryCard.y + DATA.deliveryCard.h - 40,
        w: DATA.deliveryCard.w,
        h: 32,
      },
      { size: 8, italic: true, color: PALETTE.mutedInk, font: FONTS.body, align: "center" },
    );
  }
}

function addTotalStudents(slide: Slide, school: SchoolSlide) {
  roundRect(slide, DATA.totalStudentsCard, PALETTE.white, 0.02, {
    shadow: { type: "outer", color: "C3C8D4", blur: 14, offset: 4, angle: 90, opacity: 0.4 },
  });

  text(slide, "TOTAL STUDENTS", DATA.totalStudentsLabel, {
    size: TYPE.data.totalLabel,
    bold: true,
    color: PALETTE.brandRed,
    font: FONTS.serif,
    align: "center",
    charSpacing: 1,
  });

  // The numeral is set to fill its column, so it has to shrink for a shared
  // slide: "707" and "321+28" cannot take the same size.
  text(slide, school.students.totalDisplay, DATA.totalStudentsValue, {
    size: numeralSize(school.students.totalDisplay),
    bold: true,
    color: PALETTE.inkNavy,
    font: FONTS.serif,
    align: "center",
  });

  roundRect(slide, DATA.totalStudentsPill, PALETTE.brightRed, 0.5);
}

function addProductivity(slide: Slide, school: SchoolSlide, deck: DeckData) {
  roundRect(slide, DATA.chartCard, PALETTE.white, 0.01, {
    shadow: { type: "outer", color: "C3C8D4", blur: 12, offset: 3, angle: 90, opacity: 0.35 },
  });

  const rows = school.productivity;
  const avg = school.productivityAverage;

  // The source puts each percentage on its own line above its series label,
  // rather than running the four of them together.
  const series = [
    { pct: avg.previous, label: `${deck.previousLabel} Productivity`, color: PALETTE.brightRed },
    { pct: avg.current, label: `${deck.currentLabel} Productivity`, color: PALETTE.black },
  ];

  series.forEach((entry, i) => {
    const dx = i * DATA.legendGap;
    text(slide, `${entry.pct}%`, { ...DATA.legendPct, x: DATA.legendPct.x + dx }, {
      size: TYPE.data.productivityPct,
      bold: true,
      color: entry.color,
      font: FONTS.accent,
      align: "center",
    });
    text(
      slide,
      [
        { text: "\u25cf ", options: { color: entry.color, fontSize: TYPE.data.chartHeader + 2 } },
        {
          text: entry.label,
          options: { color: PALETTE.inkNavy, bold: true, fontSize: TYPE.data.chartHeader },
        },
      ],
      { ...DATA.legendLabel, x: DATA.legendLabel.x + dx },
      { size: TYPE.data.chartHeader, font: FONTS.serif, align: "center" },
    );
  });

  if (rows.length === 0) {
    text(slide, "No faculty rows filed for this month.", DATA.chart, {
      size: 12,
      italic: true,
      color: PALETTE.mutedInk,
      font: FONTS.body,
      align: "center",
      valign: "middle",
    });
    return;
  }

  lineChart(
    slide,
    DATA.chart,
    rows.map((r) => r.facultyName),
    [
      { name: deck.previousLabel, values: rows.map((r) => r.previousPct), color: PALETTE.redOrange },
      { name: deck.currentLabel, values: rows.map((r) => r.currentPct), color: PALETTE.black },
    ],
    { labelRotate: -45, labelSize: TYPE.data.chartAxis },
  );

  // The source deck overlays the table on the chart. Past ~12 faculty that
  // stops fitting, so the table splits into two side-by-side blocks instead of
  // spilling off the slide — which is exactly what the original does for the
  // 22-row school.
  const half = Math.ceil(rows.length / 2);
  const split = rows.length > 12;
  const blocks = split ? [rows.slice(0, half), rows.slice(half)] : [rows];
  const blockW = split ? DATA.chartTable.w / 2 - 6 : DATA.chartTable.w;

  blocks.forEach((block, index) => {
    const offset = split ? index * half : 0;
    redHeaderTable(
      slide,
      {
        x: DATA.chartTable.x + index * (blockW + 12),
        y: DATA.chartTable.y,
        w: blockW,
        h: DATA.chartTable.h,
      },
      [
        "Sr No",
        "Faculty Name",
        "Designation",
        "School",
        `${deck.previousLabel} Productivity`,
        `${deck.currentLabel} Productivity`,
      ],
      block.map((r, i) => [
        offset + i + 1,
        r.facultyName,
        r.designation,
        r.schoolCode,
        `${r.previousPct}%`,
        `${r.currentPct}%`,
      ]),
      scaleCols([44, 140, 160, 52, 100, 100], blockW),
      index === blocks.length - 1
        ? ["", "", "", "", `${avg.previous}%`, `${avg.current}%`]
        : undefined,
      // A split table has half the width per column, so its type has to come
      // down with it or every cell wraps a letter at a time.
      { fontPt: split ? TYPE.data.tableTight : TYPE.data.table, rowH: DATA.chartTableRowH },
    );
  });
}

/** Keep the supplied column proportions but make them add up to `width`. */
function scaleCols(cols: number[], width: number) {
  const total = cols.reduce((a, b) => a + b, 0);
  return cols.map((c) => (c / total) * width);
}

function addGauges(slide: Slide, school: SchoolSlide) {
  const { total, degree, diploma, certificate } = school.students;
  const share = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const entries = [
    { label: "Degree Students", value: degree, color: PALETTE.brandRed },
    { label: "Diploma Students", value: diploma, color: PALETTE.amber },
    { label: "Certificate Students", value: certificate, color: PALETTE.lightAmber },
  ];

  entries.forEach((entry, i) => {
    const box = DATA.gaugeCards[i]!;

    roundRect(slide, box, PALETTE.white, 0.03, {
      shadow: { type: "outer", color: "C3C8D4", blur: 12, offset: 3, angle: 90, opacity: 0.4 },
    });
    gauge(
      slide,
      {
        x: box.x + DATA.gaugeArc.dx,
        y: box.y + DATA.gaugeArc.dy,
        w: DATA.gaugeArc.w,
        h: DATA.gaugeArc.h,
      },
      share(entry.value),
      entry.color,
    );

    text(
      slide,
      `${entry.label} -\n${entry.value} (${share(entry.value)}%)`,
      {
        x: box.x + DATA.gaugeCaption.dx,
        y: box.y + DATA.gaugeCaption.dy,
        w: DATA.gaugeCaption.w,
        h: DATA.gaugeCaption.h,
      },
      {
        size: TYPE.data.gaugeCaption,
        bold: true,
        color: PALETTE.inkNavy,
        font: FONTS.serif,
        align: "center",
      },
    );
  });
}

function addFacultyDetails(slide: Slide, school: SchoolSlide) {
  roundRect(slide, DATA.facultyCard, PALETTE.white, 0.01, {
    shadow: { type: "outer", color: "C3C8D4", blur: 12, offset: 3, angle: 90, opacity: 0.3 },
  });

  text(slide, "Faculty Details", DATA.facultyHeading, {
    size: TYPE.data.facultyHeading,
    bold: true,
    color: PALETTE.brightRed,
    font: FONTS.display,
    align: "center",
    underline: true,
  });

  const { teaching, labAssistants, visiting } = school.faculty;

  donut(
    slide,
    DATA.donut,
    ["Teaching", "Lab Assistants", "Visiting"],
    [teaching, labAssistants, visiting],
    [PALETTE.pink, PALETTE.darkRed, PALETTE.gold],
  );

  const legend = [
    { label: "Teaching", value: teaching, color: PALETTE.pink },
    { label: "Lab Assistants", value: labAssistants, color: PALETTE.darkRed },
    { label: "Visiting", value: visiting, color: PALETTE.gold },
  ];

  legend.forEach((entry, i) => {
    const y = DATA.legend.y + i * DATA.legendRowH;
    rect(slide, { x: DATA.legend.x, y: y + 12, w: 22, h: 22 }, entry.color);
    text(
      slide,
      `${entry.label}  -  ${entry.value}`,
      { x: DATA.legend.x + 44, y, w: DATA.legend.w - 44, h: 44 },
      {
        size: TYPE.data.legend,
        bold: true,
        color: PALETTE.inkNavy,
        font: FONTS.serif,
        valign: "middle",
      },
    );
    rect(
      slide,
      { x: DATA.legend.x, y: y + DATA.legendRowH - 14, w: DATA.legend.w, h: 1 },
      PALETTE.gridLine,
    );
  });
}

/**
 * A school that has not filed still gets its slide — silently dropping it would
 * quietly change a 22-slide deck into a shorter one and nobody would notice who
 * was missing.
 */
function addAwaitingNotice(slide: Slide, school: SchoolSlide) {
  roundRect(slide, { x: 420, y: 380, w: 1080, h: 280 }, PALETTE.cardGrey, 0.04);
  text(
    slide,
    "Awaiting submission",
    { x: 420, y: 424, w: 1080, h: 80 },
    { size: 27, bold: true, color: PALETTE.brandRed, font: FONTS.display, align: "center" },
  );
  text(
    slide,
    `${school.memberCodes.join(", ")} had not filed a monthly report when this deck was exported.`,
    { x: 470, y: 520, w: 980, h: 100 },
    { size: TYPE.data.notice, color: PALETTE.mutedInk, font: FONTS.body, align: "center" },
  );
}

/**
 * Georgia's digits run about 0.52em wide, measured from the installed face. 28pt
 * reproduces the source deck's numeral exactly; the budget only bites for an
 * unusually long shared-slide total, which shrinks rather than overrunning.
 */
function numeralSize(value: string) {
  const budget = Math.floor(300 / (0.52 * Math.max(1, value.length)));
  return Math.min(TYPE.data.totalValue, budget);
}
