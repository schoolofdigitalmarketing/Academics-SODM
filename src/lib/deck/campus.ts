import type { CampusRow } from "@/lib/deck/types";

/**
 * The campus attendance figure: a flat mean across the schools that filed,
 * rounded up — not a student-weighted one, and not rounded to nearest.
 *
 * That is how the Director's own deck computes it. Its September 2026 campus
 * table prints 61% for August and 65% for September; against the eleven
 * per-school figures printed beside them:
 *
 *            printed   flat mean   nearest   ceiling   student-weighted
 *   August      61        60.18       60        61            59.09
 *   September   65        64.45       64        65            64.43
 *
 * Only a flat mean rounded up reproduces both, so that is what this does.
 * Reproducing the department's arithmetic matters more than improving on it,
 * and `MonthlyDeck.campusAttendanceOverride` is there for the month they want
 * a different number.
 *
 * Schools that have not filed sit at 0 and are left out rather than dragging
 * the campus average down with them.
 */
export function campusAverage(rows: CampusRow[], which: "previous" | "current") {
  const pick = (row: CampusRow) =>
    which === "previous" ? row.previousAttendancePct : row.attendancePct;

  const filed = rows.filter((row) => pick(row) > 0);
  if (filed.length === 0) return 0;
  return Math.ceil(filed.reduce((sum, row) => sum + pick(row), 0) / filed.length);
}
