/**
 * Month naming for the deck.
 *
 * The source deck writes September as "Sept", not "Sep", and that string is
 * printed on every chart legend, so it is spelled out here rather than taken
 * from `Intl`, which would give "Sep".
 */
const SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sept", "Oct", "Nov", "Dec",
];

const LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type Period = { year: number; month: number };

export function shortMonth(month: number) {
  return SHORT[clampMonth(month) - 1];
}

export function longMonth(month: number) {
  return LONG[clampMonth(month) - 1];
}

/** "Sept 2026" */
export function periodLabel({ year, month }: Period) {
  return `${shortMonth(month)} ${year}`;
}

/** "September 2026" */
export function periodLongLabel({ year, month }: Period) {
  return `${longMonth(month)} ${year}`;
}

export function previousPeriod({ year, month }: Period): Period {
  return month <= 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

export function nextPeriod({ year, month }: Period): Period {
  return month >= 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
}

/** "2026-09", the value a month input works with. */
export function toMonthInput({ year, month }: Period) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Parses a "YYYY-MM" month input; returns null when it is not one. */
export function fromMonthInput(value: string | null | undefined): Period | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || year < 2000 || year > 2999) return null;
  return { year, month };
}

function clampMonth(month: number) {
  return Math.min(12, Math.max(1, Math.round(month)));
}
