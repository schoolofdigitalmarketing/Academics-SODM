import "server-only";

import { campusAverage } from "@/lib/deck/campus";
import { prisma } from "@/lib/prisma";
import type { CampusRow, DeckData, DeckLogo, ProductivityRow, SchoolSlide } from "@/lib/deck/types";
import { type Period, periodLabel, previousPeriod, shortMonth } from "@/lib/deck/period";

/** Reports carry one line per bullet; blank lines are skipped. */
export function toBullets(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.replace(/^[\s•\-*]+/, "").trim())
    .filter(Boolean);
}

type ReportWithRows = Awaited<ReturnType<typeof loadReports>>[number];

async function loadReports(period: Period) {
  return prisma.monthlyReport.findMany({
    where: { periodYear: period.year, periodMonth: period.month },
    include: { facultyRows: { orderBy: { sortOrder: "asc" } } },
  });
}

/**
 * Everything the renderers need for one month, in one place.
 *
 * Both the .pptx export and the on-screen preview call this, so what the
 * Director reviews is exactly what they download.
 */
export async function buildDeckData(period: Period): Promise<DeckData> {
  const prev = previousPeriod(period);

  const [schools, reports, previousReports, deckRow, brand] = await Promise.all([
    prisma.school.findMany({ where: { isActive: true }, orderBy: { deckOrder: "asc" } }),
    loadReports(period),
    prisma.monthlyReport.findMany({
      where: { periodYear: prev.year, periodMonth: prev.month },
      select: { schoolId: true, attendancePct: true },
    }),
    prisma.monthlyDeck.findUnique({
      where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
      include: { groupOverrides: true },
    }),
    prisma.brandSettings.findUnique({ where: { id: "singleton" } }),
  ]);

  const reportBySchool = new Map(reports.map((r) => [r.schoolId, r]));
  const prevAttendance = new Map(previousReports.map((r) => [r.schoolId, r.attendancePct]));

  const campusRows: CampusRow[] = schools.map((school) => ({
    schoolCode: school.code,
    previousAttendancePct: prevAttendance.get(school.id) ?? 0,
    attendancePct: reportBySchool.get(school.id)?.attendancePct ?? 0,
    totalStudents: reportBySchool.get(school.id)?.totalStudents ?? 0,
  }));

  const campusTotalStudents = campusRows.reduce((sum, r) => sum + r.totalStudents, 0);

  // Group the schools that share a slide, preserving deck order.
  const groups = new Map<string, typeof schools>();
  for (const school of schools) {
    const bucket = groups.get(school.deckGroup) ?? [];
    bucket.push(school);
    groups.set(school.deckGroup, bucket);
  }

  const overrides = new Map((deckRow?.groupOverrides ?? []).map((o) => [o.deckGroup, o]));

  const slides: SchoolSlide[] = [...groups.entries()].map(([deckGroup, members]) =>
    buildSchoolSlide(deckGroup, members, reportBySchool, overrides.get(deckGroup)),
  );

  return {
    periodYear: period.year,
    periodMonth: period.month,
    periodLabel: periodLabel(period),
    previousLabel: shortMonth(prev.month),
    currentLabel: shortMonth(period.month),
    directorName: deckRow?.directorName || brand?.directorName || "The Director",
    campusLabel: deckRow?.campusLabel || brand?.campusLabel || "Campus",
    logo: await loadLogo(brand?.logoBlobUrl, brand?.logoMimeType),
    campusRows,
    campusAttendancePct:
      deckRow?.campusAttendanceOverride ?? campusAverage(campusRows, "current"),
    campusTotalStudents,
    schools: slides,
  };
}

type Override = {
  syllabusCoveragePct: number | null;
  assignmentPct: number | null;
  attendancePct: number | null;
  internalAssessmentPct: number | null;
};

function buildSchoolSlide(
  deckGroup: string,
  members: { id: string; code: string; deckLabel: string }[],
  reportBySchool: Map<string, ReportWithRows>,
  override?: Override,
): SchoolSlide {
  const filed = members
    .map((m) => ({ school: m, report: reportBySchool.get(m.id) }))
    .filter((entry): entry is { school: typeof members[number]; report: ReportWithRows } =>
      Boolean(entry.report),
    );

  const missingCodes = members.filter((m) => !reportBySchool.has(m.id)).map((m) => m.code);
  const tagLabel = members[0]?.deckLabel ?? deckGroup;

  if (filed.length === 0) {
    return emptySlide(deckGroup, tagLabel, members.map((m) => m.code), missingCodes);
  }

  const sum = (pick: (r: ReportWithRows) => number) =>
    filed.reduce((total, entry) => total + pick(entry.report), 0);

  const total = sum((r) => r.totalStudents);

  // A shared slide's delivery bars are a student-weighted mean unless the
  // Director has set an explicit figure for the group.
  const blend = (pick: (r: ReportWithRows) => number) => {
    if (filed.length === 1) return pick(filed[0].report);
    if (total === 0) {
      return Math.round(sum(pick) / filed.length);
    }
    return Math.round(
      filed.reduce((acc, e) => acc + pick(e.report) * e.report.totalStudents, 0) / total,
    );
  };

  const productivity: ProductivityRow[] = filed.flatMap((entry) =>
    entry.report.facultyRows.map((row) => ({
      facultyName: row.facultyName,
      designation: row.designation,
      schoolCode: entry.school.code,
      previousPct: row.previousPct,
      currentPct: row.currentPct,
    })),
  );

  const avg = (pick: (r: ProductivityRow) => number) =>
    productivity.length === 0
      ? 0
      : Math.round(productivity.reduce((acc, r) => acc + pick(r), 0) / productivity.length);

  return {
    deckGroup,
    tagLabel,
    memberCodes: members.map((m) => m.code),
    submitted: true,
    missingCodes,
    delivery: {
      syllabusCoveragePct: override?.syllabusCoveragePct ?? blend((r) => r.syllabusCoveragePct),
      assignmentPct: override?.assignmentPct ?? blend((r) => r.assignmentPct),
      attendancePct: override?.attendancePct ?? blend((r) => r.attendancePct),
      internalAssessmentPct:
        override?.internalAssessmentPct ?? blend((r) => r.internalAssessmentPct),
    },
    deliveryIsBlended: filed.length > 1 && !override,
    students: {
      total,
      // "321+28" rather than "349": the Director's deck shows the split so the
      // audience can see both schools in a shared slide.
      totalDisplay:
        filed.length > 1
          ? filed.map((e) => e.report.totalStudents).join("+")
          : String(total),
      degree: sum((r) => r.degreeStudents),
      diploma: sum((r) => r.diplomaStudents),
      certificate: sum((r) => r.certificateStudents),
    },
    faculty: {
      teaching: sum((r) => r.teachingCount),
      labAssistants: sum((r) => r.labAssistantCount),
      visiting: sum((r) => r.visitingCount),
    },
    productivity,
    productivityAverage: {
      previous: avg((r) => r.previousPct),
      current: avg((r) => r.currentPct),
    },
    narrative: {
      // On a shared slide the narrative blocks are concatenated rather than
      // one school's being dropped.
      focusAreas: filed.map((e) => e.report.focusAreas).filter(Boolean).join("\n\n"),
      workInProgress: filed.flatMap((e) => toBullets(e.report.workInProgress)),
      challenges: filed.flatMap((e) => toBullets(e.report.challenges)),
      suggestions: filed.flatMap((e) => toBullets(e.report.suggestions)),
    },
  };
}

function emptySlide(
  deckGroup: string,
  tagLabel: string,
  memberCodes: string[],
  missingCodes: string[],
): SchoolSlide {
  return {
    deckGroup,
    tagLabel,
    memberCodes,
    submitted: false,
    missingCodes,
    delivery: {
      syllabusCoveragePct: 0,
      assignmentPct: 0,
      attendancePct: 0,
      internalAssessmentPct: 0,
    },
    deliveryIsBlended: false,
    students: { total: 0, totalDisplay: "—", degree: 0, diploma: 0, certificate: 0 },
    faculty: { teaching: 0, labAssistants: 0, visiting: 0 },
    productivity: [],
    productivityAverage: { previous: 0, current: 0 },
    narrative: { focusAreas: "", workInProgress: [], challenges: [], suggestions: [] },
  };
}

/**
 * The logo is fetched from Blob storage at export time and inlined. A failure
 * here must never fail the export — the title slide falls back to a text mark,
 * which is far better than handing the Director an error instead of a deck.
 */
async function loadLogo(url?: string | null, mimeType?: string | null): Promise<DeckLogo | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) return null;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0) return null;
    return { base64: buffer.toString("base64"), mimeType: mimeType || "image/png" };
  } catch {
    return null;
  }
}
