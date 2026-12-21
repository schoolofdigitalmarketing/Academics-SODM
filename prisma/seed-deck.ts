/**
 * Seeds the campus-wide layer the Director's deck is built from: the 11 AAFT
 * schools, a Director account, a dean per school, and a complete September 2026
 * month so the generated deck can be put beside the original.
 *
 * Safe to re-run. It upserts rather than clearing, so a dean's account and a
 * corrected school name survive a reseed.
 *
 *   npm run db:seed:deck
 *
 * The aggregate figures — attendance, strength, delivery percentages, the
 * printed productivity averages and the number of faculty rows — are the real
 * September 2026 ones from the Director's deck. Faculty NAMES are fictional and
 * their individual percentages are spread around the published average: only
 * the row count and the name lengths affect the layout, and per-person
 * productivity figures have no business sitting in a seed file. The narrative
 * blocks are representative text in the deck's register, not a transcript of
 * what any dean actually wrote.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const DEMO_PASSWORD = "sodm12345";

/** September 2026 is the month transcribed from the Director's deck. */
const PERIOD = { year: 2026, month: 9 };
const PREVIOUS = { year: 2026, month: 8 };

type SchoolSpec = {
  code: string;
  deckLabel: string;
  deckGroup: string;
  /** Delivery bars: syllabus, assignment, attendance, internal assessment. */
  delivery: [number, number, number, number];
  /** Students: total, degree, diploma, certificate. */
  students: [number, number, number, number];
  /** Faculty: teaching, lab assistants, visiting. */
  faculty: [number, number, number];
  /** Published productivity averages: previous month, current month. */
  productivity: [number, number];
  facultyRows: number;
  /** Attendance % for the previous month — the campus chart's first series. */
  previousAttendance: number;
  narrative: {
    focusAreas: string;
    workInProgress: string[];
    challenges: string[];
    suggestions: string[];
  };
};

/**
 * In the Director's deck order. SODA sits last because that is where the
 * campus tables put it, while its slide still pairs with SOC: schools share a
 * slide by `deckGroup`, and a group takes the position of its first member.
 */
const SCHOOLS: SchoolSpec[] = [
  {
    code: "SOA",
    deckLabel: "SOA",
    deckGroup: "SOA",
    delivery: [44, 43, 64, 75],
    students: [707, 637, 70, 0],
    faculty: [24, 0, 1],
    productivity: [83, 88],
    facultyRows: 22,
    previousAttendance: 59,
    narrative: {
      focusAreas:
        "Raising attendance in the first-year cohorts and closing the assignment backlog before the internal assessment window.",
      workInProgress: [
        "Weekly attendance review with class mentors",
        "Make-up sessions for pending practical submissions",
        "Industry masterclass series for final-year students",
      ],
      challenges: [
        "Attendance dips around shoot schedules",
        "Large cohort makes one-to-one mentoring slow",
      ],
      suggestions: [
        "Mentor-wise attendance targets reviewed fortnightly",
        "Block practical submissions into a single assessment week",
      ],
    },
  },
  {
    code: "SOC",
    deckLabel: "SOC & SODA",
    deckGroup: "SOC_SODA",
    delivery: [42, 40, 50, 75],
    students: [321, 321, 0, 0],
    faculty: [8, 2, 2],
    productivity: [100, 84],
    facultyRows: 8,
    previousAttendance: 50,
    narrative: {
      focusAreas:
        "Bringing syllabus coverage back on track and lifting attendance, which has stayed flat for two months.",
      workInProgress: [
        "Revised teaching plan to recover lost sessions",
        "Portfolio reviews ahead of the semester end",
      ],
      challenges: ["Attendance static month on month", "Assignment submission rate below target"],
      suggestions: [
        "Parent intimation for students below 60% attendance",
        "Weekly submission checkpoints instead of end-of-term",
      ],
    },
  },
  {
    code: "SOM",
    deckLabel: "SOM",
    deckGroup: "SOM",
    delivery: [66, 50, 65, 80],
    students: [311, 237, 63, 11],
    faculty: [9, 1, 4],
    productivity: [89, 93],
    facultyRows: 8,
    previousAttendance: 45,
    narrative: {
      focusAreas:
        "Consolidating the attendance gain of the last month and pushing assignment submission past the halfway mark.",
      workInProgress: ["Ensemble rehearsals for the semester recital", "Grade-wise practical tests"],
      challenges: ["Assignment submission lagging behind syllabus coverage"],
      suggestions: ["Practical submissions assessed in the studio rather than carried home"],
    },
  },
  {
    code: "SOAPRE",
    deckLabel: "SOAPRE",
    deckGroup: "SOAPRE",
    delivery: [42, 40, 67, 80],
    students: [277, 152, 125, 0],
    faculty: [8, 0, 0],
    productivity: [85, 93],
    facultyRows: 8,
    previousAttendance: 61,
    narrative: {
      focusAreas: "Syllabus recovery for the diploma batches and steady attendance above two-thirds.",
      workInProgress: ["Catch-up classes for the diploma groups", "Guest faculty for applied modules"],
      challenges: ["Syllabus coverage behind plan", "Two modules still awaiting a visiting expert"],
      suggestions: ["Confirm visiting faculty a month in advance"],
    },
  },
  {
    code: "SOJMC",
    deckLabel: "SOJMC",
    deckGroup: "SOJMC",
    delivery: [40, 35, 72, 80],
    students: [262, 258, 0, 4],
    faculty: [7, 0, 0],
    productivity: [100, 98],
    facultyRows: 7,
    previousAttendance: 67,
    narrative: {
      focusAreas: "Newsroom practice for the second-year batch and clearing the assignment backlog.",
      workInProgress: ["Campus bulletin production cycle", "Field reporting assignments"],
      challenges: ["Assignment coverage is the lowest of the delivery metrics"],
      suggestions: ["Shorter, more frequent assignments instead of one long submission"],
    },
  },
  {
    code: "AAFT ST",
    deckLabel: "AAFT ST",
    deckGroup: "AAFTST",
    delivery: [88, 80, 74, 80],
    // The source deck prints 217 students but gauges of 0 / 172 / 12, which sum
    // to 184 — 33 students unaccounted for. The platform refuses a split that
    // does not add up, so the 33 sit in Degree here. Worth the Director's eye:
    // one of the two printed figures is wrong at source.
    students: [217, 33, 172, 12],
    faculty: [8, 7, 11],
    productivity: [87, 96],
    facultyRows: 8,
    previousAttendance: 60,
    narrative: {
      focusAreas: "Holding the highest delivery figures on campus while the new diploma intake settles.",
      workInProgress: ["Skill assessments for the new intake", "Lab rota for the extended batches"],
      challenges: ["Lab capacity is tight across the larger practical groups"],
      suggestions: ["Second lab slot in the evening for the overflow groups"],
    },
  },
  {
    code: "SODM",
    deckLabel: "SODM",
    deckGroup: "SODM",
    delivery: [30, 50, 55, 80],
    students: [154, 99, 54, 1],
    faculty: [6, 0, 1],
    productivity: [96, 98],
    facultyRows: 6,
    previousAttendance: 64,
    narrative: {
      focusAreas:
        "Recovering syllabus coverage after a slow start to the term, and arresting the drop in attendance.",
      workInProgress: [
        "Live client projects for the final-year batch",
        "Certification drive across the analytics modules",
      ],
      challenges: ["Attendance down on last month", "Syllabus coverage is the lowest on campus"],
      suggestions: [
        "Extra sessions on Saturdays to recover coverage",
        "Mentor calls home for students below 50% attendance",
      ],
    },
  },
  {
    code: "SOP",
    deckLabel: "SOP",
    deckGroup: "SOP",
    delivery: [50, 50, 77, 80],
    students: [160, 66, 92, 2],
    faculty: [7, 1, 1],
    productivity: [99, 90],
    facultyRows: 6,
    previousAttendance: 79,
    narrative: {
      focusAreas: "Keeping attendance at the top of the campus table and lifting syllabus coverage to match.",
      workInProgress: ["Outdoor practical schedule", "Print review for the diploma portfolios"],
      challenges: ["Equipment turnaround slows the practical schedule"],
      suggestions: ["Stagger the equipment booking across batches"],
    },
  },
  {
    code: "SODSAI",
    deckLabel: "SODSAI",
    deckGroup: "SODSAI",
    delivery: [35, 20, 65, 80],
    students: [95, 72, 23, 0],
    faculty: [6, 0, 0],
    productivity: [89, 87],
    facultyRows: 6,
    previousAttendance: 57,
    narrative: {
      focusAreas: "Assignment submission, which is well behind every other metric this month.",
      workInProgress: ["Lab-based assignment clinics", "Capstone project allocation"],
      challenges: ["Assignment submission at 20%", "Students juggling certification coursework"],
      suggestions: ["Assignments completed and graded inside the lab session"],
    },
  },
  {
    code: "SOFA",
    deckLabel: "SOFA",
    deckGroup: "SOFA",
    delivery: [53, 55, 60, 80],
    students: [115, 115, 0, 0],
    faculty: [4, 0, 0],
    productivity: [100, 82],
    facultyRows: 4,
    previousAttendance: 68,
    narrative: {
      focusAreas: "Attendance, which slipped this month, and studio discipline for the junior batches.",
      workInProgress: ["Studio critique cycle", "Material workshops for the first year"],
      challenges: ["Attendance down eight points on last month"],
      suggestions: ["Attendance reviewed in the weekly studio briefing"],
    },
  },
  {
    code: "SODA",
    deckLabel: "SOC & SODA",
    deckGroup: "SOC_SODA",
    delivery: [42, 40, 60, 75],
    students: [28, 28, 0, 0],
    faculty: [2, 0, 0],
    productivity: [100, 84],
    facultyRows: 2,
    previousAttendance: 52,
    narrative: {
      focusAreas: "Building the new cohort's studio practice and keeping the small batch engaged.",
      workInProgress: ["Studio project reviews", "Software training refresher"],
      challenges: ["Small batch size limits peer learning"],
      suggestions: ["Joint studio sessions with SOC for critique weeks"],
    },
  },
];

const CAMPUS_LABEL = "Sec 16 Campus";

/**
 * The shared SOC & SODA slide needs one set of bars. These are the figures the
 * source deck prints, which match neither member exactly — the override exists
 * precisely because a shared slide has no single correct number.
 */
const SOC_SODA_OVERRIDE = {
  syllabusCoveragePct: 42,
  assignmentPct: 40,
  attendancePct: 60,
  internalAssessmentPct: 75,
};

/* Fictional faculty names. See the header note. */
const FIRST = [
  "Aarav", "Bhavna", "Chirag", "Deepa", "Esha", "Farhan", "Gauri", "Harish",
  "Ira", "Jatin", "Kavya", "Lalit", "Meera", "Nikhil", "Oishi", "Pranav",
  "Ritu", "Sahil", "Tanvi", "Umesh", "Vandana", "Yash",
];
const LAST = [
  "Sharma", "Krishnan", "Iyer", "Mehta", "Banerjee", "Nair", "Chauhan",
  "Rastogi", "Fernandes", "Pillai", "Deshmukh", "Bhatt", "Sengupta", "Rao",
  "Varma", "Ahuja", "Joshi", "Menon", "Kulkarni", "Gill",
];
const DESIGNATIONS = [
  "Assistant Professor",
  "Associate Professor",
  "Professor",
  "Visiting Faculty",
];

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/**
 * Percentages for one school's faculty whose mean is exactly `average`, so the
 * total row on the slide matches the figure the Director's deck printed.
 */
function spread(count: number, average: number): number[] {
  const values = Array.from({ length: count }, (_, i) =>
    clamp(average + [-5, 3, -2, 6, -4, 1, 4, -3][i % 8]),
  );
  let drift = average * count - values.reduce((sum, v) => sum + v, 0);
  for (let pass = 0; drift !== 0 && pass < count * 200; pass += 1) {
    const i = pass % count;
    const step = drift > 0 ? 1 : -1;
    const next = values[i]! + step;
    if (next >= 0 && next <= 100) {
      values[i] = next;
      drift -= step;
    }
  }
  return values;
}

function facultyRowsFor(spec: SchoolSpec, offset: number) {
  const previous = spread(spec.facultyRows, spec.productivity[0]);
  const current = spread(spec.facultyRows, spec.productivity[1]);
  return Array.from({ length: spec.facultyRows }, (_, i) => ({
    sortOrder: i,
    facultyName: `${FIRST[(offset + i * 3) % FIRST.length]} ${LAST[(offset + i * 7) % LAST.length]}`,
    designation:
      i === 0 ? "Dean" : i === 1 ? "Head of Department" : DESIGNATIONS[i % DESIGNATIONS.length]!,
    previousPct: previous[i]!,
    currentPct: current[i]!,
  }));
}

export async function seedDeck(prisma: PrismaClient) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  console.log("Seeding schools…");
  const schoolByCode = new Map<string, string>();
  for (const [index, spec] of SCHOOLS.entries()) {
    const school = await prisma.school.upsert({
      where: { code: spec.code },
      // `name` is only set on create: a department that has typed the full name
      // in should not lose it to a reseed.
      create: {
        code: spec.code,
        name: spec.code,
        deckLabel: spec.deckLabel,
        deckGroup: spec.deckGroup,
        deckOrder: index,
      },
      update: { deckLabel: spec.deckLabel, deckGroup: spec.deckGroup, deckOrder: index },
    });
    schoolByCode.set(spec.code, school.id);
  }

  const sodmId = schoolByCode.get("SODM")!;

  // Everyone already in the platform is SODM: it was a SODM-only department
  // record system before the deck layer went on top.
  await prisma.user.updateMany({
    where: { schoolId: null, role: { in: ["ADMIN", "FACULTY"] } },
    data: { schoolId: sodmId },
  });

  console.log("Seeding the Director and deans…");
  const director = await prisma.user.upsert({
    where: { email: "director@aaft.test" },
    create: {
      name: "Director (AAFT)",
      email: "director@aaft.test",
      passwordHash,
      role: "DIRECTOR",
      designation: "Director",
    },
    // Password and name stay as they are once a real person owns the account.
    update: { role: "DIRECTOR" },
  });

  const deans: { email: string; code: string }[] = [];
  for (const spec of SCHOOLS) {
    // SODM's HOD already exists from the department seed.
    if (spec.code === "SODM") continue;
    const slug = spec.code.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const email = `dean.${slug}@aaft.test`;
    await prisma.user.upsert({
      where: { email },
      create: {
        name: `Dean, ${spec.code}`,
        email,
        passwordHash,
        role: "ADMIN",
        designation: "Dean",
        schoolId: schoolByCode.get(spec.code)!,
      },
      update: { schoolId: schoolByCode.get(spec.code)!, role: "ADMIN" },
    });
    deans.push({ email, code: spec.code });
  }

  console.log("Seeding campus branding…");
  await prisma.brandSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", campusLabel: CAMPUS_LABEL },
    update: {},
  });

  console.log(`Seeding reports for ${PERIOD.month}/${PERIOD.year}…`);
  let nameOffset = 0;
  for (const spec of SCHOOLS) {
    const schoolId = schoolByCode.get(spec.code)!;

    const values = {
      syllabusCoveragePct: spec.delivery[0],
      assignmentPct: spec.delivery[1],
      attendancePct: spec.delivery[2],
      internalAssessmentPct: spec.delivery[3],
      totalStudents: spec.students[0],
      degreeStudents: spec.students[1],
      diplomaStudents: spec.students[2],
      certificateStudents: spec.students[3],
      teachingCount: spec.faculty[0],
      labAssistantCount: spec.faculty[1],
      visitingCount: spec.faculty[2],
      focusAreas: spec.narrative.focusAreas,
      workInProgress: spec.narrative.workInProgress.join("\n"),
      challenges: spec.narrative.challenges.join("\n"),
      suggestions: spec.narrative.suggestions.join("\n"),
      status: "SUBMITTED" as const,
      submittedAt: new Date(Date.UTC(PERIOD.year, PERIOD.month, 3, 9, 0, 0)),
    };

    const report = await prisma.monthlyReport.upsert({
      where: {
        schoolId_periodYear_periodMonth: {
          schoolId,
          periodYear: PERIOD.year,
          periodMonth: PERIOD.month,
        },
      },
      create: { schoolId, periodYear: PERIOD.year, periodMonth: PERIOD.month, ...values },
      update: values,
    });

    await prisma.facultyProductivity.deleteMany({ where: { reportId: report.id } });
    await prisma.facultyProductivity.createMany({
      data: facultyRowsFor(spec, nameOffset).map((row) => ({ ...row, reportId: report.id })),
    });
    nameOffset += spec.facultyRows;

    // August exists only to give the campus chart its previous-month series.
    // Attendance is the one August figure the source deck states, so it is the
    // only one seeded — inventing the rest would be inventing data.
    await prisma.monthlyReport.upsert({
      where: {
        schoolId_periodYear_periodMonth: {
          schoolId,
          periodYear: PREVIOUS.year,
          periodMonth: PREVIOUS.month,
        },
      },
      create: {
        schoolId,
        periodYear: PREVIOUS.year,
        periodMonth: PREVIOUS.month,
        attendancePct: spec.previousAttendance,
        totalStudents: spec.students[0],
        degreeStudents: spec.students[1],
        diplomaStudents: spec.students[2],
        certificateStudents: spec.students[3],
        status: "SUBMITTED",
        submittedAt: new Date(Date.UTC(PREVIOUS.year, PREVIOUS.month, 3, 9, 0, 0)),
      },
      update: { attendancePct: spec.previousAttendance },
    });
  }

  console.log("Seeding deck settings…");
  const deck = await prisma.monthlyDeck.upsert({
    where: {
      periodYear_periodMonth: { periodYear: PERIOD.year, periodMonth: PERIOD.month },
    },
    create: {
      periodYear: PERIOD.year,
      periodMonth: PERIOD.month,
      campusLabel: CAMPUS_LABEL,
      // No campusAttendanceOverride. campusAverage() rounds the flat mean up,
      // which lands on the 61% / 65% the source deck prints, so the figure is
      // computed rather than forced. The override stays available on the Deck
      // settings form for a month the Director wants a different number.
    },
    update: { campusLabel: CAMPUS_LABEL, campusAttendanceOverride: null },
  });

  await prisma.deckGroupOverride.upsert({
    where: { deckId_deckGroup: { deckId: deck.id, deckGroup: "SOC_SODA" } },
    create: { deckId: deck.id, deckGroup: "SOC_SODA", ...SOC_SODA_OVERRIDE },
    update: SOC_SODA_OVERRIDE,
  });

  return { director: director.email, deans, password: DEMO_PASSWORD };
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const result = await seedDeck(prisma);
    console.log("\nDone. Sign in with:");
    console.log(`  Director  ${result.director}  /  ${result.password}`);
    console.log(`  Deans     dean.<code>@aaft.test  /  ${result.password}`);
    console.log("  SODM      the existing hod@sodm.test account\n");
  } finally {
    await prisma.$disconnect();
  }
}

// Only runs when this file is the entry point, so `prisma/seed.ts` can import
// `seedDeck` without triggering a second connection.
if (process.argv[1] && process.argv[1].endsWith("seed-deck.ts")) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
