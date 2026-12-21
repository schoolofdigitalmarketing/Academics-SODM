import "server-only";

import { prisma } from "@/lib/prisma";
import type { Period } from "@/lib/deck/period";

/**
 * Loading, prefilling and saving a school's monthly report.
 *
 * Prefill only ever *suggests*. It is offered as a button on an empty form and
 * never overwrites a figure a dean has already typed — the platform's own
 * records and a dean's considered number can legitimately disagree, and the
 * dean's is the one that goes in front of the Director.
 */

export const EMPTY_REPORT = {
  syllabusCoveragePct: 0,
  assignmentPct: 0,
  attendancePct: 0,
  internalAssessmentPct: 0,
  totalStudents: 0,
  degreeStudents: 0,
  diplomaStudents: 0,
  certificateStudents: 0,
  teachingCount: 0,
  labAssistantCount: 0,
  visitingCount: 0,
  focusAreas: "",
  workInProgress: "",
  challenges: "",
  suggestions: "",
};

export async function loadReport(schoolId: string, period: Period) {
  return prisma.monthlyReport.findUnique({
    where: {
      schoolId_periodYear_periodMonth: {
        schoolId,
        periodYear: period.year,
        periodMonth: period.month,
      },
    },
    include: { facultyRows: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function loadSubmissionStatus(period: Period) {
  const [schools, reports] = await Promise.all([
    prisma.school.findMany({ where: { isActive: true }, orderBy: { deckOrder: "asc" } }),
    prisma.monthlyReport.findMany({
      where: { periodYear: period.year, periodMonth: period.month },
      select: {
        schoolId: true,
        status: true,
        submittedAt: true,
        updatedAt: true,
        totalStudents: true,
        submittedBy: { select: { name: true } },
      },
    }),
  ]);

  const bySchool = new Map(reports.map((r) => [r.schoolId, r]));
  return schools.map((school) => ({ school, report: bySchool.get(school.id) ?? null }));
}

export type PrefillSuggestion = {
  available: boolean;
  reason: string;
  values: Partial<typeof EMPTY_REPORT>;
  facultyRows: { facultyName: string; designation: string }[];
};

/**
 * Suggests figures from the records this platform already holds.
 *
 * Only SODM keeps its records here, so every other school gets an honest
 * "nothing to prefill" rather than a page of zeroes dressed up as data.
 */
export async function prefillFromPlatform(schoolId: string): Promise<PrefillSuggestion> {
  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  const none: PrefillSuggestion = {
    available: false,
    reason: school
      ? `${school.code} keeps its records outside this platform, so there is nothing to prefill. Enter the figures below.`
      : "Unknown school.",
    values: {},
    facultyRows: [],
  };

  if (!school || school.code !== "SODM") return none;

  const [students, plans, deliveries, faculty] = await Promise.all([
    prisma.student.findMany({
      where: { status: "ACTIVE" },
      select: { batch: { select: { program: true } } },
    }),
    prisma.sessionPlan.count(),
    prisma.sessionDelivery.count({ where: { sessionPlanId: { not: null } } }),
    prisma.user.findMany({
      where: { isActive: true, schoolId, role: { in: ["ADMIN", "FACULTY"] } },
      select: { name: true, designation: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // The platform tracks a batch's programme as free text, so degree vs diploma
  // vs certificate is inferred from the programme name. It is a starting point
  // for the dean to correct, not an authority.
  const tally = { degree: 0, diploma: 0, certificate: 0 };
  for (const student of students) {
    const program = student.batch.program.toLowerCase();
    if (program.includes("certificate")) tally.certificate += 1;
    else if (program.includes("diploma")) tally.diploma += 1;
    else tally.degree += 1;
  }

  return {
    available: true,
    reason:
      "Suggested from SODM's own records in this platform. Check every figure — attendance, assignment and internal assessment are not tracked here and still need entering.",
    values: {
      totalStudents: students.length,
      degreeStudents: tally.degree,
      diplomaStudents: tally.diploma,
      certificateStudents: tally.certificate,
      syllabusCoveragePct: plans === 0 ? 0 : Math.round((deliveries / plans) * 100),
      teachingCount: faculty.length,
    },
    facultyRows: faculty.map((f) => ({
      facultyName: f.name,
      designation: f.designation ?? "Assistant Professor",
    })),
  };
}
