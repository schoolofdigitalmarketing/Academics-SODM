import PptxGenJS from "pptxgenjs";

import { FONTS, PALETTE, TYPE } from "@/lib/deck/theme";
import { type Box, inch, toInches } from "@/lib/deck/layout";

/**
 * Shared shape builders for the deck.
 *
 * Everything here takes px in the 1920x1080 frame from `layout.ts` and converts
 * on the way out, so no caller ever does inch arithmetic by hand.
 */

/** pptxgenjs does not export its Slide type directly; derive it from the API. */
export type Slide = ReturnType<PptxGenJS["addSlide"]>;

export const NO_LINE = { type: "none" as const };

export function rect(slide: Slide, box: Box, color: string, opts: Record<string, unknown> = {}) {
  slide.addShape("rect", { ...toInches(box), fill: { color }, line: NO_LINE, ...opts });
}

export function roundRect(
  slide: Slide,
  box: Box,
  color: string,
  /** Corner radius as a fraction of the shorter side, which is what OOXML wants. */
  radius = 0.5,
  opts: Record<string, unknown> = {},
) {
  slide.addShape("roundRect", {
    ...toInches(box),
    fill: { color },
    line: NO_LINE,
    rectRadius: radius,
    ...opts,
  });
}

export function ellipse(slide: Slide, box: Box, color: string, opts: Record<string, unknown> = {}) {
  slide.addShape("ellipse", { ...toInches(box), fill: { color }, line: NO_LINE, ...opts });
}

type TextOpts = {
  size: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  font?: string;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  lineSpacingMultiple?: number;
  charSpacing?: number;
  underline?: boolean;
  /** Text-box inset in inches. pptxgenjs defaults to 0.05in on every side. */
  margin?: number;
  /** false keeps a label on one line instead of breaking it to fit the box. */
  wrap?: boolean;
};

/** `size` is a PowerPoint point size, straight from `TYPE`. */
export function text(
  slide: Slide,
  content: string | PptxGenJS.TextProps[],
  box: Box,
  { size, color = PALETTE.black, font, underline, ...rest }: TextOpts,
) {
  slide.addText(content as never, {
    ...toInches(box),
    fontSize: size,
    color,
    fontFace: font,
    ...(underline ? { underline: { style: "sng" as const } } : {}),
    ...rest,
  });
}

/**
 * One "Academic Delivery" bar: a full-width red track with an orange lead
 * sized to the percentage. Measured off the source deck — a 44% bar fills
 * 113 of 256px, so the fill really is a plain linear fraction.
 */
export function progressBar(
  slide: Slide,
  track: Box,
  pct: number,
  { label, labelDy, pctDx }: { label: string; labelDy: number; pctDx: number },
) {
  const clamped = Math.max(0, Math.min(100, pct));

  text(slide, label, { x: track.x - 4, y: track.y + labelDy, w: track.w + 60, h: 30 }, {
    size: TYPE.data.barLabel,
    bold: true,
    color: PALETTE.inkNavy,
    font: FONTS.serif,
    valign: "middle",
  });

  roundRect(slide, track, PALETTE.brightRed, 0.5);
  if (clamped > 0) {
    roundRect(
      slide,
      { ...track, w: Math.max(track.h, (track.w * clamped) / 100) },
      PALETTE.orange,
      0.5,
    );
  }

  text(slide, `${Math.round(clamped)}%`, { x: track.x + pctDx, y: track.y - 10, w: 100, h: 42 }, {
    size: TYPE.data.barPct,
    bold: true,
    color: PALETTE.inkNavy,
    font: FONTS.serif,
    valign: "middle",
  });
}

/**
 * Half-ring gauges, in the deck's two flavours.
 *
 * "needle": the school slides. The ring is drawn *full* in the series colour
 * and the needle carries the value — a 0% gauge still shows a complete ring.
 * "fill": the title card, where the ring fills to the value over a lavender
 * track and there is no needle.
 *
 * PowerPoint has no gauge chart, so both are a doughnut whose lower half is
 * painted out: an equal hidden slice plus `firstSliceAng: 270`.
 */
export function gauge(
  slide: Slide,
  box: Box,
  pct: number,
  color: string,
  style: "needle" | "fill" = "needle",
) {
  const clamped = Math.max(0, Math.min(100, pct));
  // The ring is a half-circle, so the chart itself has to be square and sit
  // with its lower half below the box.
  const chartBox = { x: box.x, y: box.y, w: box.w, h: box.w };

  const slices =
    style === "fill"
      ? { labels: ["filled", "empty", "hidden"], values: [clamped, 100 - clamped, 100], colors: [color, PALETTE.gaugeTrack, PALETTE.white] }
      : { labels: ["ring", "hidden"], values: [100, 100], colors: [color, PALETTE.white] };

  slide.addChart(
    "doughnut",
    [{ name: "gauge", labels: slices.labels, values: slices.values }],
    {
      ...toInches(chartBox),
      holeSize: 55,
      firstSliceAng: 270,
      showLegend: false,
      showValue: false,
      showTitle: false,
      chartColors: slices.colors,
      titleFontFace: FONTS.body,
      legendFontFace: FONTS.body,
      dataBorder: { pt: 0, color: PALETTE.white },
    },
  );

  if (style === "fill") return;

  // Needle. pptxgenjs rotates a shape about its own centre, so the rect is
  // placed with its centre already on the needle's midpoint and then turned —
  // rotating a rect that merely starts at the hub swings the tip somewhere
  // else entirely.
  const cx = box.x + box.w / 2;
  const cy = box.y + box.w / 2;
  const len = box.w * 0.33;
  const angle = -90 + clamped * 1.8;
  const radians = (angle * Math.PI) / 180;
  const midX = cx + (len / 2) * Math.sin(radians);
  const midY = cy - (len / 2) * Math.cos(radians);

  slide.addShape("rect", {
    x: inch(midX - 2.5),
    y: inch(midY - len / 2),
    w: inch(5),
    h: inch(len),
    fill: { color },
    line: NO_LINE,
    rotate: Math.round(angle),
  });
  ellipse(slide, { x: cx - 7, y: cy - 7, w: 14, h: 14 }, color);
}

export function donut(
  slide: Slide,
  box: Box,
  labels: string[],
  values: number[],
  colors: string[],
) {
  slide.addChart("doughnut", [{ name: "Faculty", labels, values }], {
    ...toInches(box),
    holeSize: 48,
    showLegend: false,
    showValue: false,
    showTitle: false,
    chartColors: colors,
    titleFontFace: FONTS.body,
    legendFontFace: FONTS.body,
    dataBorder: { pt: 2, color: PALETTE.white },
  });
}

export type SeriesSpec = { name: string; values: number[]; color: string };

/** Two-series line chart with point markers, as used on slides 2 and 3+. */
export function lineChart(
  slide: Slide,
  box: Box,
  labels: string[],
  series: SeriesSpec[],
  { labelRotate = -45, labelSize = TYPE.campus.axis }: { labelRotate?: number; labelSize?: number } = {},
) {
  slide.addChart(
    "line",
    series.map((s) => ({ name: s.name, labels, values: s.values })),
    {
      ...toInches(box),
      chartColors: series.map((s) => s.color),
      lineSize: 3,
      lineSmooth: true,
      lineDataSymbol: "circle",
      lineDataSymbolSize: 9,
      showLegend: false,
      showValue: false,
      showTitle: false,
      valAxisMinVal: 0,
      titleFontFace: FONTS.body,
      legendFontFace: FONTS.body,
      valAxisMaxVal: 100,
      valAxisMajorUnit: 20,
      valAxisLabelFormatCode: '0"%"',
      valAxisLabelFontSize: labelSize,
      valAxisLabelFontFace: FONTS.body,
      catAxisLabelFontSize: labelSize,
      catAxisLabelFontFace: FONTS.body,
      catAxisLabelRotate: labelRotate,
      valGridLine: { style: "solid", size: 1, color: PALETTE.gridLine },
      catGridLine: { style: "none" },
      border: { pt: 0, color: PALETTE.white },
    },
  );
}

/** Column chart with value labels above each bar (the student-strength chart). */
export function columnChart(slide: Slide, box: Box, labels: string[], values: number[]) {
  slide.addChart("bar", [{ name: "Students", labels, values }], {
    ...toInches(box),
    barDir: "col",
    barGapWidthPct: 40,
    chartColors: [PALETTE.brightRed],
    showLegend: false,
    showTitle: false,
    showValue: true,
    titleFontFace: FONTS.body,
    legendFontFace: FONTS.body,
    // The source deck prints these white inside each column, but drops a short
    // column's label above it instead — Canva switches per point. PowerPoint
    // cannot, so every label goes above the column: a legible 28 matters more
    // than white-on-red for the tall ones.
    dataLabelColor: PALETTE.inkNavy,
    dataLabelFontSize: TYPE.campus.columnLabel,
    dataLabelFontFace: FONTS.body,
    dataLabelFontBold: true,
    dataLabelPosition: "outEnd",
    catAxisLabelFontSize: TYPE.campus.columnAxis,
    catAxisLabelFontFace: FONTS.body,
    catAxisLabelRotate: -45,
    valAxisLabelFontSize: TYPE.campus.columnAxis,
    valAxisLabelFontFace: FONTS.body,
    valGridLine: { style: "solid", size: 1, color: PALETTE.gridLine },
  });
}

/**
 * The red-header tables that sit over both line charts. Native PowerPoint
 * tables rather than pictures, so the Director can still edit a figure after
 * export.
 */
export function redHeaderTable(
  slide: Slide,
  box: Box,
  headers: string[],
  rows: (string | number)[][],
  colW: number[],
  totalRow?: (string | number)[],
  { fontPt = TYPE.data.table, rowH = 16 }: { fontPt?: number; rowH?: number } = {},
) {
  type Cell = {
    text: string;
    options: { fill: { color: string }; color: string; bold?: boolean };
  };

  const cells = (values: (string | number)[], fill: string, color: string, bold = false): Cell[] =>
    values.map((value) => ({
      text: String(value),
      options: { fill: { color: fill }, color, bold },
    }));

  const all: Cell[][] = [
    cells(headers, PALETTE.brandRed, PALETTE.white, true),
    ...rows.map((row) => cells(row, PALETTE.white, PALETTE.inkNavy)),
  ];
  if (totalRow) {
    all.push(cells(totalRow, PALETTE.brightRed, PALETTE.white, true));
  }

  slide.addTable(all as never, {
    x: inch(box.x),
    y: inch(box.y),
    w: inch(box.w),
    colW: colW.map(inch),
    rowH: inch(rowH),
    border: { type: "solid", pt: 0.5, color: "3A3A3A" },
    fontFace: FONTS.body,
    fontSize: fontPt,
    align: "center",
    valign: "middle",
    margin: 0,
    autoPage: false,
  });
}
