import { campusAverage } from "@/lib/deck/campus";
import { CAMPUS } from "@/lib/deck/layout";
import { FONTS, PALETTE, TYPE } from "@/lib/deck/theme";
import type { DeckData } from "@/lib/deck/types";

import { type Slide, columnChart, lineChart, rect, redHeaderTable, roundRect, text } from "./primitives";

/**
 * Slide 2 — the campus roll-up.
 *
 * Attendance month-on-month on the left, student strength on the right, each
 * with the red-header table the Director's audience expects to read off.
 */
export function addCampusSlide(slide: Slide, deck: DeckData) {
  slide.background = { color: PALETTE.white };

  const rows = deck.campusRows;
  const codes = rows.map((r) => r.schoolCode);

  // ---- left: attendance -------------------------------------------------
  rect(slide, CAMPUS.leftTab, PALETTE.brandRed);
  text(slide, "Attendance %", CAMPUS.leftTitle, {
    size: TYPE.campus.heading,
    bold: true,
    color: PALETTE.white,
    font: FONTS.accent,
    align: "center",
    valign: "middle",
  });

  roundRect(slide, CAMPUS.leftCard, PALETTE.white, 0.02, {
    line: { color: "2B2B2B", width: 1 },
  });

  text(
    slide,
    [
      { text: "\u25cf ", options: { color: PALETTE.pink, fontSize: TYPE.campus.legend + 2 } },
      {
        text: `${deck.previousLabel}      `,
        options: { color: PALETTE.inkNavy, bold: true, fontSize: TYPE.campus.legend },
      },
      { text: "\u25cf ", options: { color: PALETTE.black, fontSize: TYPE.campus.legend + 2 } },
      {
        text: deck.currentLabel,
        options: { color: PALETTE.inkNavy, bold: true, fontSize: TYPE.campus.legend },
      },
    ],
    { x: CAMPUS.leftCard.x, y: CAMPUS.leftCard.y + 2, w: CAMPUS.leftCard.w, h: 36 },
    { size: TYPE.campus.legend, font: FONTS.display, align: "center" },
  );

  lineChart(
    slide,
    CAMPUS.leftChart,
    codes,
    [
      { name: deck.previousLabel, values: rows.map((r) => r.previousAttendancePct), color: PALETTE.pink },
      { name: deck.currentLabel, values: rows.map((r) => r.attendancePct), color: PALETTE.black },
    ],
  );

  redHeaderTable(
    slide,
    CAMPUS.leftTable,
    ["S.no", "School", deck.previousLabel, deck.currentLabel],
    rows.map((r, i) => [i + 1, r.schoolCode, `${r.previousAttendancePct}%`, `${r.attendancePct}%`]),
    [52, 128, 68, 68],
    // The current-month total is the same figure the footer prints, so the
    // table and the footer can never disagree on the page.
    ["", "", `${campusAverage(rows, "previous")}%`, `${deck.campusAttendancePct}%`],
    { fontPt: TYPE.campus.table, rowH: 24 },
  );

  // ---- right: student strength ------------------------------------------
  roundRect(slide, CAMPUS.rightCard, PALETTE.white, 0.02, {
    line: { color: "2B2B2B", width: 1 },
  });

  text(slide, "Total Student Strength", CAMPUS.rightTitle, {
    size: TYPE.campus.headingRight,
    bold: true,
    color: PALETTE.brightRed,
    font: FONTS.accent,
    align: "center",
    valign: "middle",
  });

  columnChart(slide, CAMPUS.rightChart, codes, rows.map((r) => r.totalStudents));

  redHeaderTable(
    slide,
    CAMPUS.rightTable,
    ["S.no", "School", "Strength"],
    rows.map((r, i) => [i + 1, r.schoolCode, r.totalStudents]),
    [66, 158, 116],
    ["", "", deck.campusTotalStudents],
    { fontPt: TYPE.campus.table, rowH: 24 },
  );

  text(
    slide,
    `Average Attendance of ${deck.campusLabel} - ${deck.campusAttendancePct}%`,
    CAMPUS.footer,
    {
      size: TYPE.campus.footer,
      bold: true,
      color: PALETTE.brightRed,
      font: FONTS.accent,
      align: "center",
      underline: true,
    },
  );
}
