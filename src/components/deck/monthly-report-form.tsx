"use client";

import { Plus, Trash2, Wand2 } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { saveMonthlyReport, submitMonthlyReport } from "@/lib/actions/monthly-report";
import type { ActionState } from "@/lib/forms";
import { Button, Card, Field, FormError, Input, Textarea } from "@/components/ui";

export type ReportValues = {
  syllabusCoveragePct: number;
  assignmentPct: number;
  attendancePct: number;
  internalAssessmentPct: number;
  totalStudents: number;
  degreeStudents: number;
  diplomaStudents: number;
  certificateStudents: number;
  teachingCount: number;
  labAssistantCount: number;
  visitingCount: number;
  focusAreas: string;
  workInProgress: string;
  challenges: string;
  suggestions: string;
};

export type FacultyRowValues = {
  facultyName: string;
  designation: string;
  previousPct: number;
  currentPct: number;
};

export type Prefill = {
  available: boolean;
  reason: string;
  values: Partial<ReportValues>;
  facultyRows: { facultyName: string; designation: string }[];
};

type NumericKey =
  | "syllabusCoveragePct"
  | "assignmentPct"
  | "attendancePct"
  | "internalAssessmentPct"
  | "totalStudents"
  | "degreeStudents"
  | "diplomaStudents"
  | "certificateStudents"
  | "teachingCount"
  | "labAssistantCount"
  | "visitingCount";

type Row = FacultyRowValues & { key: string };

let rowSeq = 0;
const newRow = (row?: Partial<FacultyRowValues>): Row => ({
  key: `row-${rowSeq++}`,
  facultyName: row?.facultyName ?? "",
  designation: row?.designation ?? "",
  previousPct: row?.previousPct ?? 0,
  currentPct: row?.currentPct ?? 0,
});

function Actions({ locked }: { locked: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
      <Button type="submit" name="intent" value="save" variant="secondary" disabled={pending || locked}>
        {pending ? "Saving…" : "Save draft"}
      </Button>
      <Button type="submit" name="intent" value="submit" disabled={pending || locked}>
        {pending ? "Saving…" : "Submit to Director"}
      </Button>
      <span className="text-xs text-slate-500">
        A draft is yours to keep editing. Submitting tells the Director the figures are final.
      </span>
    </div>
  );
}

export function MonthlyReportForm({
  schoolId,
  period,
  initial,
  facultyRows,
  prefill,
  locked,
}: {
  schoolId: string;
  period: string;
  initial: ReportValues;
  facultyRows: FacultyRowValues[];
  prefill: Prefill;
  locked: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    // Both buttons post the same fields; the submitter decides whether this is
    // a draft or a final submission.
    async (prev, formData) =>
      formData.get("intent") === "submit"
        ? submitMonthlyReport(prev, formData)
        : saveMonthlyReport(prev, formData),
    {},
  );

  const [values, setValues] = useState<ReportValues>(initial);
  const [rows, setRows] = useState<Row[]>(
    facultyRows.length > 0 ? facultyRows.map((row) => newRow(row)) : [newRow()],
  );

  const setNumber = (key: NumericKey, raw: string) =>
    setValues((v) => ({ ...v, [key]: raw === "" ? 0 : Math.max(0, Math.round(Number(raw) || 0)) }));

  const setRow = (key: string, patch: Partial<FacultyRowValues>) =>
    setRows((list) => list.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  /**
   * Fills the form from the platform's own records. It only ever writes into a
   * field the dean has left at zero, and only adds faculty who are not already
   * on the list — a figure someone has typed is never quietly replaced.
   */
  const applyPrefill = () => {
    setValues((v) => {
      const next = { ...v };
      for (const [key, value] of Object.entries(prefill.values)) {
        if (typeof value === "number" && next[key as NumericKey] === 0) {
          next[key as NumericKey] = value;
        }
      }
      return next;
    });
    setRows((list) => {
      const named = new Set(
        list.map((row) => row.facultyName.trim().toLowerCase()).filter(Boolean),
      );
      const additions = prefill.facultyRows
        .filter((row) => !named.has(row.facultyName.trim().toLowerCase()))
        .map((row) => newRow(row));
      const existing = list.filter((row) => row.facultyName.trim() !== "");
      return [...existing, ...additions].length > 0 ? [...existing, ...additions] : list;
    });
  };

  const parts = values.degreeStudents + values.diplomaStudents + values.certificateStudents;
  const mismatch = values.totalStudents > 0 && parts !== values.totalStudents;

  const number = (key: NumericKey, props: { max?: number } = {}) => (
    <Input
      type="number"
      min={0}
      max={props.max}
      name={key}
      value={values[key]}
      onChange={(e) => setNumber(key, e.target.value)}
      disabled={locked}
    />
  );

  const text = (key: "focusAreas" | "workInProgress" | "challenges" | "suggestions", rows_ = 4) => (
    <Textarea
      name={key}
      rows={rows_}
      value={values[key]}
      onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
      disabled={locked}
    />
  );

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="schoolId" value={schoolId} />
      <input type="hidden" name="period" value={period} />

      {state.error ? <FormError message={state.error} /> : null}
      {state.ok ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Saved.
        </p>
      ) : null}

      {prefill.available ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="max-w-2xl text-sm text-slate-600">{prefill.reason}</p>
          <Button type="button" variant="secondary" onClick={applyPrefill} disabled={locked}>
            <Wand2 className="h-4 w-4" strokeWidth={1.8} />
            Fill from platform records
          </Button>
        </Card>
      ) : (
        <p className="text-sm text-slate-500">{prefill.reason}</p>
      )}

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-800">Academic delivery</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">
          The four bars on your slide. Percentages, 0 to 100.
        </p>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Syllabus coverage %">{number("syllabusCoveragePct", { max: 100 })}</Field>
          <Field label="Assignment %">{number("assignmentPct", { max: 100 })}</Field>
          <Field label="Attendance %">{number("attendancePct", { max: 100 })}</Field>
          <Field label="Internal assessment %">
            {number("internalAssessmentPct", { max: 100 })}
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-800">Students</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">
          Degree, diploma and certificate have to add up to the total.
        </p>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Total students">{number("totalStudents")}</Field>
          <Field label="Degree">{number("degreeStudents")}</Field>
          <Field label="Diploma">{number("diplomaStudents")}</Field>
          <Field label="Certificate">{number("certificateStudents")}</Field>
        </div>
        {mismatch ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Degree + diploma + certificate is {parts}, but the total says {values.totalStudents}.
          </p>
        ) : null}
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-800">Faculty strength</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">The Faculty Details donut on your slide.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Teaching">{number("teachingCount")}</Field>
          <Field label="Lab assistants">{number("labAssistantCount")}</Field>
          <Field label="Visiting">{number("visitingCount")}</Field>
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Faculty productivity</h2>
            <p className="mt-1 text-sm text-slate-500">
              One row per faculty member — last month and this month, as percentages.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setRows((list) => [...list, newRow()])}
            disabled={locked}
          >
            <Plus className="h-4 w-4" strokeWidth={1.8} />
            Add row
          </Button>
        </div>

        <div className="space-y-2">
          <div className="hidden gap-3 px-1 text-xs font-medium uppercase tracking-wide text-slate-400 sm:grid sm:grid-cols-[1.6fr_1.2fr_5rem_5rem_2.5rem]">
            <span>Faculty name</span>
            <span>Designation</span>
            <span>Prev %</span>
            <span>This %</span>
            <span />
          </div>
          {rows.map((row) => (
            <div
              key={row.key}
              className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1.6fr_1.2fr_5rem_5rem_2.5rem] sm:items-center sm:border-0 sm:p-1"
            >
              <Input
                name="facultyName"
                placeholder="Name"
                value={row.facultyName}
                onChange={(e) => setRow(row.key, { facultyName: e.target.value })}
                disabled={locked}
              />
              <Input
                name="facultyDesignation"
                placeholder="Designation"
                value={row.designation}
                onChange={(e) => setRow(row.key, { designation: e.target.value })}
                disabled={locked}
              />
              <Input
                name="facultyPrevious"
                type="number"
                min={0}
                max={100}
                value={row.previousPct}
                onChange={(e) =>
                  setRow(row.key, { previousPct: Math.max(0, Number(e.target.value) || 0) })
                }
                disabled={locked}
              />
              <Input
                name="facultyCurrent"
                type="number"
                min={0}
                max={100}
                value={row.currentPct}
                onChange={(e) =>
                  setRow(row.key, { currentPct: Math.max(0, Number(e.target.value) || 0) })
                }
                disabled={locked}
              />
              <button
                type="button"
                onClick={() => setRows((list) => list.filter((r) => r.key !== row.key))}
                disabled={locked}
                aria-label={`Remove ${row.facultyName || "row"}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Blank names are dropped when you save, so an unused row is harmless.
        </p>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-800">Narrative</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">
          Your second slide. Put each bullet on its own line — the deck turns lines into bullets.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Focus areas and planning for upcoming month" hint="A short paragraph.">
            {text("focusAreas")}
          </Field>
          <Field label="Work in progress" hint="One per line.">
            {text("workInProgress")}
          </Field>
          <Field label="Challenges" hint="One per line.">
            {text("challenges")}
          </Field>
          <Field label="Suggestions" hint="One per line.">
            {text("suggestions")}
          </Field>
        </div>
      </Card>

      <Actions locked={locked} />
    </form>
  );
}
