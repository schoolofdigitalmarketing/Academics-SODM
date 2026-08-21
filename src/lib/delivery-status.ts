import { differenceInCalendarDays } from "date-fns";

/** A week's slip is the threshold for calling a session off plan. */
const DRIFT_TOLERANCE_DAYS = 7;

/**
 * Variance is derived from the two dates rather than typed in, so the delivery
 * report can never disagree with the dates it is showing.
 */
export function deriveDeliveryStatus(plannedDate: Date, actualDate: Date) {
  const drift = differenceInCalendarDays(actualDate, plannedDate);
  if (drift > DRIFT_TOLERANCE_DAYS) return "DELAYED" as const;
  if (drift < -DRIFT_TOLERANCE_DAYS) return "AHEAD" as const;
  return "ON_TRACK" as const;
}
