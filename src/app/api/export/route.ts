import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { rowsToXlsx } from "@/lib/excel";
import { isAdmin } from "@/lib/rbac";
import { REPORTS, buildReport, isReportKey } from "@/lib/reports";

/**
 * Exports are HOD-only: a spreadsheet leaves the platform and its access
 * controls behind, so bulk extraction stays with the person accountable for it.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isAdmin(user)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const key = new URL(request.url).searchParams.get("report") ?? "";
  if (!isReportKey(key)) {
    return NextResponse.json({ error: "Unknown report." }, { status: 400 });
  }

  const rows = await buildReport(key);
  const buffer = await rowsToXlsx(REPORTS[key].label, rows);
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="SODM-${key}-${stamp}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
