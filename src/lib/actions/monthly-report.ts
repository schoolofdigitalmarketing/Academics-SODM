"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { type Period, fromMonthInput } from "@/lib/deck/period";
import { parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import {
  assert,
  canEditMonthlyReport,
  canManageDeck,
  ForbiddenError,
} from "@/lib/rbac";

const pct = z.coerce.number().int().min(0, "Percentages start at 0.").max(100, "Percentages stop at 100.");
const count = z.coerce.number().int().min(0, "Counts cannot be negative.").max(100000);

const reportSchema = z.object({
  schoolId: z.string().min(1),
  period: z.string().min(1),

  syllabusCoveragePct: pct,
  assignmentPct: pct,
  attendancePct: pct,
  internalAssessmentPct: pct,

  totalStudents: count,
  degreeStudents: count,
  diplomaStudents: count,
  certificateStudents: count,

  teachingCount: count,
  labAssistantCount: count,
  visitingCount: count,

  focusAreas: z.string().trim().max(4000),
  workInProgress: z.string().trim().max(4000),
  challenges: z.string().trim().max(4000),
  suggestions: z.string().trim().max(4000),
});

type FacultyRow = {
  sortOrder: number;
  facultyName: string;
  designation: string;
  previousPct: number;
  currentPct: number;
};

/**
 * The faculty table is a variable number of rows, so it arrives as repeated
 * field names. `parseForm` collapses repeats (it uses Object.fromEntries), so
 * these are read straight off the FormData instead.
 */
function readFacultyRows(formData: FormData): FacultyRow[] {
  const names = formData.getAll("facultyName").map(String);
  const designations = formData.getAll("facultyDesignation").map(String);
  const previous = formData.getAll("facultyPrevious").map(String);
  const current = formData.getAll("facultyCurrent").map(String);

  const clamp = (value: string) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

  return names
    .map((name, i) => ({
      sortOrder: i,
      facultyName: name.trim(),
      designation: (designations[i] ?? "").trim() || "Faculty",
      previousPct: clamp(previous[i] ?? "0"),
      currentPct: clamp(current[i] ?? "0"),
    }))
    .filter((row) => row.facultyName.length > 0)
    .map((row, i) => ({ ...row, sortOrder: i }));
}

/** Refuses any write once the Director has locked the month. */
async function assertUnlocked(period: Period) {
  const deck = await prisma.monthlyDeck.findUnique({
    where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
    select: { lockedAt: true },
  });
  if (deck?.lockedAt) {
    throw new ForbiddenError("This month has been locked by the Director and can no longer be edited.");
  }
}

async function persist(formData: FormData, submit: boolean): Promise<ActionState> {
  const parsed = parseForm(reportSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const period = fromMonthInput(parsed.data.period);
  if (!period) return { error: "Pick a month." };

  const input = parsed.data;
  const parts = input.degreeStudents + input.diplomaStudents + input.certificateStudents;
  if (input.totalStudents > 0 && parts !== input.totalStudents) {
    return {
      error: `Degree + diploma + certificate is ${parts}, which does not match the total of ${input.totalStudents}.`,
    };
  }

  const facultyRows = readFacultyRows(formData);

  return runAction(async () => {
    const user = await requireUser();
    assert(canEditMonthlyReport(user, input.schoolId), "You can only file for your own school.");
    await assertUnlocked(period);

    const { schoolId, period: _period, ...values } = input;
    void _period;

    const submission = submit
      ? { status: "SUBMITTED" as const, submittedAt: new Date(), submittedById: user.id }
      : {};

    // One transaction: the faculty table is replaced wholesale, so a partial
    // write must not leave a report half-carrying last month's rows.
    await prisma.$transaction(async (tx) => {
      const report = await tx.monthlyReport.upsert({
        where: {
          schoolId_periodYear_periodMonth: {
            schoolId,
            periodYear: period.year,
            periodMonth: period.month,
          },
        },
        create: {
          schoolId,
          periodYear: period.year,
          periodMonth: period.month,
          ...values,
          ...submission,
        },
        update: { ...values, ...submission },
      });

      await tx.facultyProductivity.deleteMany({ where: { reportId: report.id } });
      if (facultyRows.length > 0) {
        await tx.facultyProductivity.createMany({
          data: facultyRows.map((row) => ({ ...row, reportId: report.id })),
        });
      }
    });

    revalidatePath("/monthly-report");
    revalidatePath("/directors-presentation");
  });
}

export async function saveMonthlyReport(_prev: ActionState, formData: FormData) {
  return persist(formData, false);
}

export async function submitMonthlyReport(_prev: ActionState, formData: FormData) {
  return persist(formData, true);
}

/** Director sends a report back to its school for another pass. */
export async function returnMonthlyReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const reportId = String(formData.get("reportId") ?? "");
  if (!reportId) return { error: "Missing report." };

  return runAction(async () => {
    const user = await requireUser();
    assert(canManageDeck(user), "Only the Director can send a report back.");
    await prisma.monthlyReport.update({
      where: { id: reportId },
      data: { status: "RETURNED", submittedAt: null, submittedById: null },
    });
    revalidatePath("/directors-presentation");
    revalidatePath("/monthly-report");
  });
}

const deckSchema = z.object({
  period: z.string().min(1),
  directorName: z.string().trim().max(200),
  campusLabel: z.string().trim().max(200),
  campusAttendanceOverride: z.string().trim(),
});

export async function saveDeckSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(deckSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const period = fromMonthInput(parsed.data.period);
  if (!period) return { error: "Pick a month." };

  const raw = parsed.data.campusAttendanceOverride;
  let override: number | null = null;
  if (raw !== "") {
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      return { error: "Campus attendance must be a number between 0 and 100, or left blank." };
    }
    override = Math.round(value);
  }

  const values = {
    directorName: parsed.data.directorName || null,
    campusLabel: parsed.data.campusLabel || null,
    campusAttendanceOverride: override,
  };

  return runAction(async () => {
    const user = await requireUser();
    assert(canManageDeck(user), "Only the Director can change deck settings.");
    await prisma.monthlyDeck.upsert({
      where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
      create: { periodYear: period.year, periodMonth: period.month, ...values },
      update: values,
    });
    revalidatePath("/directors-presentation");
  });
}

export async function setDeckLock(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const period = fromMonthInput(String(formData.get("period") ?? ""));
  if (!period) return { error: "Pick a month." };
  const lock = String(formData.get("lock") ?? "") === "on";

  return runAction(async () => {
    const user = await requireUser();
    assert(canManageDeck(user), "Only the Director can lock a month.");
    const values = lock
      ? { lockedAt: new Date(), lockedById: user.id }
      : { lockedAt: null, lockedById: null };
    await prisma.monthlyDeck.upsert({
      where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
      create: { periodYear: period.year, periodMonth: period.month, ...values },
      update: values,
    });
    revalidatePath("/directors-presentation");
    revalidatePath("/monthly-report");
  });
}

/**
 * Sets the four Academic Delivery bars for a slide shared by several schools.
 * Blank fields clear the override and fall back to the weighted mean.
 */
export async function saveGroupOverride(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const period = fromMonthInput(String(formData.get("period") ?? ""));
  if (!period) return { error: "Pick a month." };
  const deckGroup = String(formData.get("deckGroup") ?? "");
  if (!deckGroup) return { error: "Missing slide group." };

  const read = (key: string): number | null | "invalid" => {
    const raw = String(formData.get(key) ?? "").trim();
    if (raw === "") return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 100) return "invalid";
    return Math.round(value);
  };

  const fields = {
    syllabusCoveragePct: read("syllabusCoveragePct"),
    assignmentPct: read("assignmentPct"),
    attendancePct: read("attendancePct"),
    internalAssessmentPct: read("internalAssessmentPct"),
  };
  if (Object.values(fields).includes("invalid")) {
    return { error: "Each override must be a number between 0 and 100, or left blank." };
  }
  const values = fields as Record<keyof typeof fields, number | null>;

  return runAction(async () => {
    const user = await requireUser();
    assert(canManageDeck(user), "Only the Director can override a shared slide.");

    const deck = await prisma.monthlyDeck.upsert({
      where: { periodYear_periodMonth: { periodYear: period.year, periodMonth: period.month } },
      create: { periodYear: period.year, periodMonth: period.month },
      update: {},
    });

    const allBlank = Object.values(values).every((v) => v === null);
    if (allBlank) {
      await prisma.deckGroupOverride.deleteMany({ where: { deckId: deck.id, deckGroup } });
    } else {
      await prisma.deckGroupOverride.upsert({
        where: { deckId_deckGroup: { deckId: deck.id, deckGroup } },
        create: { deckId: deck.id, deckGroup, ...values },
        update: values,
      });
    }
    revalidatePath("/directors-presentation");
  });
}
