import { format } from "date-fns";

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  return format(new Date(value), "d MMM yyyy");
}

export function toDateInput(value: Date | string | null | undefined) {
  if (!value) return "";
  return format(new Date(value), "yyyy-MM-dd");
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Turn SCREAMING_SNAKE enum values into "Screaming snake" for display. */
export function humanize(value: string | null | undefined) {
  if (!value) return "—";
  const spaced = value.replace(/_/g, " ").toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export const APPROVAL_TONE = {
  PENDING: "amber",
  APPROVED: "green",
  REJECTED: "red",
} as const;

export const DELIVERY_TONE = {
  ON_TRACK: "green",
  AHEAD: "blue",
  DELAYED: "amber",
  SKIPPED: "red",
} as const;

export const SEVERITY_TONE = {
  LOW: "slate",
  MEDIUM: "amber",
  HIGH: "red",
} as const;

export const CARE_STATUS_TONE = {
  OPEN: "red",
  MONITORING: "amber",
  RESOLVED: "green",
} as const;
