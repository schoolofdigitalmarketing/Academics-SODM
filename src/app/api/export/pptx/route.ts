import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { buildDeckData } from "@/lib/deck/data";
import { fromMonthInput } from "@/lib/deck/period";
import { buildDeckPptx, deckFileName } from "@/lib/deck/pptx/build";
import { canExportDeck } from "@/lib/rbac";

/**
 * The deck carries every school's figures, so it is Director-only — the same
 * reasoning as the xlsx route next door: once a file leaves the platform it
 * leaves its access controls behind.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!canExportDeck(user)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const period = fromMonthInput(params.get("period"));
  if (!period) {
    return NextResponse.json({ error: "Pass ?period=YYYY-MM." }, { status: 400 });
  }

  const deck = await buildDeckData(period);
  const buffer = await buildDeckPptx(deck);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="${deckFileName(deck)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
