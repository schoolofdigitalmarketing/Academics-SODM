"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { saveDeckSettings, saveGroupOverride, setDeckLock } from "@/lib/actions/monthly-report";
import type { ActionState } from "@/lib/forms";
import { Button, Card, Field, FormError, Input } from "@/components/ui";

function Pending({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? pendingLabel : label}
    </Button>
  );
}

/** Director name, campus label and the printed campus attendance figure. */
export function DeckSettingsForm({
  period,
  directorName,
  campusLabel,
  campusAttendanceOverride,
  computedAttendance,
}: {
  period: string;
  directorName: string;
  campusLabel: string;
  campusAttendanceOverride: number | null;
  computedAttendance: number;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveDeckSettings, {});

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-slate-800">Deck settings</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">
        What prints on the title slide and in the campus footer, for this month only.
      </p>
      <form action={formAction} className="space-y-4">
        <FormError message={state.error} />
        <input type="hidden" name="period" value={period} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Presented by">
            <Input name="directorName" defaultValue={directorName} />
          </Field>
          <Field label="Campus label">
            <Input name="campusLabel" defaultValue={campusLabel} />
          </Field>
          <Field
            label="Campus attendance %"
            hint={`Blank prints the mean across the schools that filed (${computedAttendance}%).`}
          >
            <Input
              name="campusAttendanceOverride"
              type="number"
              min={0}
              max={100}
              defaultValue={campusAttendanceOverride ?? ""}
              placeholder={String(computedAttendance)}
            />
          </Field>
        </div>
        <div className="border-t border-slate-100 pt-4">
          <Pending label="Save settings" pendingLabel="Saving…" />
        </div>
      </form>
    </Card>
  );
}

/** Freezes the month so no school can revise a figure after the deck is built. */
export function LockControl({ period, locked }: { period: string; locked: boolean }) {
  const [state, formAction] = useActionState<ActionState, FormData>(setDeckLock, {});

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="lock" value={locked ? "" : "on"} />
      <Button type="submit" variant={locked ? "secondary" : "danger"}>
        {locked ? "Unlock month" : "Lock month"}
      </Button>
      <span className="text-xs text-slate-500">
        {locked
          ? "Locked — schools cannot change their figures."
          : "Locking stops every school editing this month."}
      </span>
      {state.error ? <span className="text-xs text-red-600">{state.error}</span> : null}
    </form>
  );
}

/**
 * The four Academic Delivery bars on a slide shared by more than one school.
 *
 * A shared slide has no single correct figure — the source deck's own
 * "SOC & SODA" bars match neither member — so the weighted mean is only a
 * default and the Director can set the printed number directly.
 */
export function GroupOverrideForm({
  period,
  deckGroup,
  tagLabel,
  memberCodes,
  current,
  override,
}: {
  period: string;
  deckGroup: string;
  tagLabel: string;
  memberCodes: string[];
  current: {
    syllabusCoveragePct: number;
    assignmentPct: number;
    attendancePct: number;
    internalAssessmentPct: number;
  };
  override: {
    syllabusCoveragePct: number | null;
    assignmentPct: number | null;
    attendancePct: number | null;
    internalAssessmentPct: number | null;
  } | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveGroupOverride, {});

  const fields = [
    { name: "syllabusCoveragePct", label: "Syllabus" },
    { name: "assignmentPct", label: "Assignment" },
    { name: "attendancePct", label: "Attendance" },
    { name: "internalAssessmentPct", label: "Internal" },
  ] as const;

  return (
    <form action={formAction} className="rounded-lg border border-slate-200 p-4">
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="deckGroup" value={deckGroup} />
      <p className="text-sm font-medium text-slate-900">{tagLabel}</p>
      <p className="mb-3 text-xs text-slate-500">
        Shared slide for {memberCodes.join(" and ")}. Blank fields fall back to the
        student-weighted mean of what the member schools filed.
      </p>
      <FormError message={state.error} />
      <div className="grid gap-3 sm:grid-cols-4">
        {fields.map((field) => (
          <Field key={field.name} label={field.label} hint={`Now ${current[field.name]}%`}>
            <Input
              name={field.name}
              type="number"
              min={0}
              max={100}
              defaultValue={override?.[field.name] ?? ""}
              placeholder={String(current[field.name])}
            />
          </Field>
        ))}
      </div>
      <div className="mt-4">
        <Pending label="Save override" pendingLabel="Saving…" />
      </div>
    </form>
  );
}
