import { NARRATIVE } from "@/lib/deck/layout";
import { FONTS, PALETTE, TYPE } from "@/lib/deck/theme";
import type { SchoolSlide } from "@/lib/deck/types";

import { type Slide, ellipse, rect, text } from "./primitives";

/**
 * Slides 4, 6, 8 … — the narrative half of each school's pair.
 *
 * White on the left for the school's own plans, a full-bleed red panel on the
 * right for what it needs from the Director.
 */
export function addSchoolNarrativeSlide(slide: Slide, school: SchoolSlide) {
  slide.background = { color: PALETTE.white };

  rect(slide, NARRATIVE.panel, PALETTE.brandRed);
  addDots(slide);

  // ---- left ------------------------------------------------------------
  // The coral swipe is a text-run highlight rather than a rectangle parked at
  // fixed coordinates, so it stays behind the right letters even if PowerPoint
  // substitutes the font.
  text(
    slide,
    [
      { text: "Focus areas and planning for upcom", options: {} },
      { text: "ing month", options: { highlight: PALETTE.coral } },
    ],
    NARRATIVE.focusHeading,
    {
      size: TYPE.narrative.focusHeading,
      bold: true,
      color: PALETTE.darkGreen,
      font: FONTS.narrativeHeading,
      lineSpacingMultiple: 1.1,
      valign: "top",
    },
  );

  text(slide, school.narrative.focusAreas || "—", NARRATIVE.focusBody, {
    size: TYPE.narrative.body,
    color: PALETTE.darkGreen,
    font: FONTS.narrativeBody,
    lineSpacingMultiple: 1.35,
    // pptxgenjs centres a text box vertically unless told otherwise, which
    // would float a short paragraph into the middle of its box.
    valign: "top",
  });

  text(
    slide,
    [
      { text: "Work in ", options: {} },
      { text: "Progress", options: { highlight: PALETTE.coral } },
    ],
    NARRATIVE.wipHeading,
    {
      size: TYPE.narrative.wipHeading,
      bold: true,
      color: PALETTE.darkGreen,
      font: FONTS.narrativeHeading,
    },
  );

  bullets(slide, school.narrative.workInProgress, NARRATIVE.wipBody, PALETTE.darkGreen, TYPE.narrative.wipBody);

  // ---- right panel -----------------------------------------------------
  text(slide, "Challenges", NARRATIVE.challengesHeading, {
    size: TYPE.narrative.panelHeading,
    bold: true,
    color: PALETTE.white,
    font: FONTS.narrativeHeading,
    underline: true,
  });
  bullets(slide, school.narrative.challenges, NARRATIVE.challengesBody, PALETTE.white);

  rect(slide, NARRATIVE.rule, "F6A79F");

  text(slide, "Suggestions", NARRATIVE.suggestionsHeading, {
    size: TYPE.narrative.panelHeading,
    bold: true,
    color: PALETTE.white,
    font: FONTS.narrativeHeading,
    underline: true,
  });
  bullets(slide, school.narrative.suggestions, NARRATIVE.suggestionsBody, PALETTE.white);
}

function bullets(
  slide: Slide,
  items: string[],
  box: { x: number; y: number; w: number; h: number },
  color: string,
  size: number = TYPE.narrative.panelBody,
) {
  if (items.length === 0) {
    text(slide, "—", box, { size, color, font: FONTS.narrativeBody });
    return;
  }

  slide.addText(
    items.map((item, i) => ({
      text: item,
      options: { bullet: true, breakLine: i < items.length - 1 },
    })),
    {
      x: box.x / 144,
      y: box.y / 144,
      w: box.w / 144,
      h: box.h / 144,
      fontSize: size,
      fontFace: FONTS.narrativeBody,
      color,
      lineSpacingMultiple: 1.3,
      paraSpaceAfter: 6,
      valign: "top",
    },
  );
}

/** The dotted grid in the top-left corner of the source slide. */
function addDots(slide: Slide) {
  const { x, y, cols, rows, gap, r } = NARRATIVE.dots;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      ellipse(
        slide,
        { x: x + col * gap, y: y + row * gap, w: r * 2, h: r * 2 },
        PALETTE.darkGreen,
      );
    }
  }
}
