import { Lock } from "lucide-react";

import { requireUser } from "@/lib/auth";
import {
  fromMonthInput,
  periodLongLabel,
  previousPeriod,
  toMonthInput,
  type Period,
} from "@/lib/deck/period";
import { formatDate } from "@/lib/format";
import { EMPTY_REPORT, loadReport, prefillFromPlatform } from "@/lib/monthly-report";
import { prisma } from "@/lib/prisma";
import { canEditMonthlyReport, isDirector } from "@/lib/rbac";
import { Badge, Card, EmptyState, PageHeader, Select } from "@/components/ui";
import { MonthlyReportForm } from "@/components/deck/monthly-report-form";

function currentPeriod(): Period {
  const now = new Date();
  return previousPeriod({ year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 });
}

export default async function MonthlyReportPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; school?: string }>;
}) {
  const user = await requireUser();
  const { period: periodParam, school: schoolParam } = await searchParams;
  const period = fromMonthInput(periodParam) ?? currentPeriod();
  const monthInput = toMonthInput(period);

  const director = isDirector(user);
  const schools = director
    ? await prisma.school.findMany({ where: { isActive: true }, orderBy: { deckOrder: "asc" } })
    : [];

  const schoolId = director ? (schoolParam ?? schools[0]?.id ?? null) : user.schoolId;

  if (!schoolId) {
    return (
      <>
        <PageHeader
          title="Monthly report"
          description="The figures and narrative your school files for the Director's monthly deck."
        />
        <Card>
          <EmptyState
            message={
              director
                ? "No schools have been set up yet. Add them under Schools first."
                : "Your account is not linked to a school, so there is no report to file. Ask the Director or an admin to set your school."
            }
          />
        </Card>
      </>
    );
  }

  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  if (!school || !canEditMonthlyReport(user, schoolId)) {
    return (
      <>
        <PageHeader title="Monthly report" />
        <Card>
          <EmptyState message="You can only file your own school's monthly report." />
        </Card>
      </>
    );
  }

  const [report, prefill, deckRow] = await Promise.all([
    loadReport(schoolId, period),
    prefillFromPlatform(schoolId),
    prisma.monthlyDeck.findUnique({
      where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
      select: { lockedAt: true },
    }),
  ]);

  const locked = Boolean(deckRow?.lockedAt);
  const values = report
    ? {
        syllabusCoveragePct: report.syllabusCoveragePct,
        assignmentPct: report.assignmentPct,
        attendancePct: report.attendancePct,
        internalAssessmentPct: report.internalAssessmentPct,
        totalStudents: report.totalStudents,
        degreeStudents: report.degreeStudents,
        diplomaStudents: report.diplomaStudents,
        certificateStudents: report.certificateStudents,
        teachingCount: report.teachingCount,
        labAssistantCount: report.labAssistantCount,
        visitingCount: report.visitingCount,
        focusAreas: report.focusAreas,
        workInProgress: report.workInProgress,
        challenges: report.challenges,
        suggestions: report.suggestions,
      }
    : EMPTY_REPORT;

  return (
    <>
      <PageHeader
        title={`Monthly report — ${school.code}`}
        description="The figures and narrative that become your two slides in the Director's deck."
        action={
          report ? (
            <Badge
              tone={
                report.status === "SUBMITTED" ? "green" : report.status === "RETURNED" ? "red" : "amber"
              }
            >
              {report.status === "SUBMITTED"
                ? `Submitted ${report.submittedAt ? formatDate(report.submittedAt) : ""}`
                : report.status === "RETURNED"
                  ? "Sent back by the Director"
                  : "Draft"}
            </Badge>
          ) : (
            <Badge tone="slate">Not started</Badge>
          )
        }
      />

      <Card className="mb-6 p-5">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Report month</span>
            <input
              type="month"
              name="period"
              defaultValue={monthInput}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </label>
          {director ? (
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">School</span>
              <Select name="school" defaultValue={schoolId} className="w-48">
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}
                  </option>
                ))}
              </Select>
            </label>
          ) : null}
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Show month
          </button>
          <span className="ml-auto self-center text-sm text-slate-500">
            {periodLongLabel(period)}
          </span>
        </form>
      </Card>

      {locked ? (
        <Card className="mb-6 flex items-center gap-2.5 border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Lock className="h-4 w-4 shrink-0" strokeWidth={1.9} />
          The Director has locked {periodLongLabel(period)}. The figures below are read-only; pick
          another month to keep working.
        </Card>
      ) : null}

      <MonthlyReportForm
        schoolId={schoolId}
        period={monthInput}
        initial={values}
        facultyRows={(report?.facultyRows ?? []).map((row) => ({
          facultyName: row.facultyName,
          designation: row.designation,
          previousPct: row.previousPct,
          currentPct: row.currentPct,
        }))}
        prefill={prefill}
        locked={locked}
      />
    </>
  );
}
