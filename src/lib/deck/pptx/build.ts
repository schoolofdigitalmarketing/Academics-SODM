import PptxGenJS from "pptxgenjs";

import { SLIDE_H, SLIDE_W, inch } from "@/lib/deck/layout";
import type { DeckData } from "@/lib/deck/types";

import { addCampusSlide } from "./campus-slide";
import { addSchoolDataSlide } from "./school-data-slide";
import { addSchoolNarrativeSlide } from "./school-narrative-slide";
import { addTitleSlide } from "./title-slide";

/**
 * Deliberately free of `server-only` and of Prisma: this module takes a plain
 * `DeckData` and returns bytes, which means the deck can be generated from a
 * script and eyeballed without standing up the app.
 */

const LAYOUT_NAME = "AAFT_16x9";

export async function buildDeckPptx(deck: DeckData): Promise<Buffer> {
  const pptx = new PptxGenJS();

  // pptxgenjs's own LAYOUT_16x9 is 10 x 5.625in. The deck is designed on a
  // 1920x1080 grid at 144px/in, so define the layout explicitly rather than
  // inheriting one that would silently rescale every coordinate.
  pptx.defineLayout({ name: LAYOUT_NAME, width: inch(SLIDE_W), height: inch(SLIDE_H) });
  pptx.layout = LAYOUT_NAME;

  pptx.title = `Monthly Report — ${deck.periodLabel}`;
  pptx.subject = `AAFT ${deck.campusLabel} monthly report`;
  pptx.company = "AAFT";
  pptx.author = deck.directorName;

  addTitleSlide(pptx.addSlide(), deck);
  addCampusSlide(pptx.addSlide(), deck);

  for (const school of deck.schools) {
    addSchoolDataSlide(pptx.addSlide(), school, deck);
    addSchoolNarrativeSlide(pptx.addSlide(), school);
  }

  const out = await pptx.write({ outputType: "nodebuffer" });
  return Buffer.from(out as ArrayBuffer);
}

/** e.g. `AAFT-Monthly-Report-2026-09.pptx` */
export function deckFileName(deck: DeckData) {
  const month = String(deck.periodMonth).padStart(2, "0");
  return `AAFT-Monthly-Report-${deck.periodYear}-${month}.pptx`;
}
