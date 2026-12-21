/**
 * Builds a sample deck straight from a fixture — no database, no server.
 *
 *   npx tsx scripts/deck-sample.ts out.pptx
 *
 * The aggregate figures are the real September 2026 ones from the Director's
 * deck, so the output can be compared with the original side by side. Faculty
 * NAMES are fictional: row counts and name lengths are what affect layout, and
 * per-person productivity figures have no business sitting in a seed file.
 */
import { writeFile } from "node:fs/promises";

import { buildDeckPptx, deckFileName } from "../src/lib/deck/pptx/build";
import type { DeckData, ProductivityRow, SchoolSlide } from "../src/lib/deck/types";

const SAMPLE_NAMES = [
  "A. Sharma", "B. Krishnan", "C. Iyer", "D. Mehta", "E. Banerjee", "F. Nair",
  "G. Chauhan", "H. Rastogi", "I. Fernandes", "J. Pillai", "K. Deshmukh",
  "L. Bhatt", "M. Sengupta", "N. Rao", "O. Qureshi", "P. Varma", "Q. Ahuja",
  "R. Joshi", "S. Menon", "T. Kulkarni", "U. Gill", "V. Dutta",
];

const DESIGNATIONS = ["Assistant Professor", "Associate Professor", "HOD", "Dean"];

function rows(count: number, code: string, prevAvg: number, currAvg: number): ProductivityRow[] {
  return Array.from({ length: count }, (_, i) => ({
    facultyName: SAMPLE_NAMES[i % SAMPLE_NAMES.length],
    designation: i === 0 ? DESIGNATIONS[3] : i === 1 ? DESIGNATIONS[2] : DESIGNATIONS[i % 2],
    schoolCode: code,
    // Spread around the published averages so the chart has real shape.
    previousPct: clamp(prevAvg + ((i * 37) % 23) - 11),
    currentPct: clamp(currAvg + ((i * 53) % 19) - 9),
  }));
}

const clamp = (n: number) => Math.max(0, Math.min(100, n));

type Spec = {
  group: string;
  tag: string;
  members: string[];
  delivery: [number, number, number, number];
  students: [number, number, number, number];
  faculty: [number, number, number];
  prod: [number, number];
  facultyRows: number;
  totalDisplay?: string;
};

// Real September 2026 figures, transcribed from the Director's deck.
const SPECS: Spec[] = [
  { group: "SOA", tag: "SOA", members: ["SOA"], delivery: [44, 43, 64, 75], students: [707, 637, 70, 0], faculty: [24, 0, 1], prod: [83, 88], facultyRows: 22 },
  { group: "SOC_SODA", tag: "SOC & SODA", members: ["SOC", "SODA"], delivery: [42, 40, 60, 75], students: [349, 349, 0, 0], faculty: [10, 2, 2], prod: [100, 84], facultyRows: 10, totalDisplay: "321+28" },
  { group: "SOM", tag: "SOM", members: ["SOM"], delivery: [66, 50, 65, 80], students: [311, 237, 63, 11], faculty: [9, 1, 4], prod: [89, 93], facultyRows: 8 },
  { group: "SOAPRE", tag: "SOAPRE", members: ["SOAPRE"], delivery: [42, 40, 67, 80], students: [277, 152, 125, 0], faculty: [8, 0, 0], prod: [85, 93], facultyRows: 8 },
  { group: "SOJMC", tag: "SOJMC", members: ["SOJMC"], delivery: [40, 35, 72, 80], students: [262, 258, 0, 4], faculty: [7, 0, 0], prod: [100, 98], facultyRows: 7 },
  { group: "AAFTST", tag: "AAFT ST", members: ["AAFT ST"], delivery: [88, 80, 74, 80], students: [217, 0, 172, 12], faculty: [8, 7, 11], prod: [87, 96], facultyRows: 8 },
  { group: "SODM", tag: "SODM", members: ["SODM"], delivery: [30, 50, 55, 80], students: [154, 99, 54, 1], faculty: [6, 0, 1], prod: [96, 98], facultyRows: 6 },
  { group: "SOP", tag: "SOP", members: ["SOP"], delivery: [50, 50, 77, 80], students: [160, 66, 92, 2], faculty: [7, 1, 1], prod: [99, 90], facultyRows: 6 },
  { group: "SODSAI", tag: "SODSAI", members: ["SODSAI"], delivery: [35, 20, 65, 80], students: [95, 72, 23, 0], faculty: [6, 0, 0], prod: [89, 87], facultyRows: 6 },
  { group: "SOFA", tag: "SOFA", members: ["SOFA"], delivery: [53, 55, 60, 80], students: [115, 115, 0, 0], faculty: [4, 0, 0], prod: [100, 82], facultyRows: 4 },
];

const schools: SchoolSlide[] = SPECS.map((s) => ({
  deckGroup: s.group,
  tagLabel: s.tag,
  memberCodes: s.members,
  submitted: true,
  missingCodes: [],
  delivery: {
    syllabusCoveragePct: s.delivery[0],
    assignmentPct: s.delivery[1],
    attendancePct: s.delivery[2],
    internalAssessmentPct: s.delivery[3],
  },
  deliveryIsBlended: s.members.length > 1,
  students: {
    total: s.students[0],
    totalDisplay: s.totalDisplay ?? String(s.students[0]),
    degree: s.students[1],
    diploma: s.students[2],
    certificate: s.students[3],
  },
  faculty: { teaching: s.faculty[0], labAssistants: s.faculty[1], visiting: s.faculty[2] },
  productivity: rows(s.facultyRows, s.members[0], s.prod[0], s.prod[1]),
  productivityAverage: { previous: s.prod[0], current: s.prod[1] },
  narrative: {
    focusAreas: `In Oct 2026, ${s.tag} will focus on effective course delivery and smooth academic integration of newly joined Degree and Diploma batches, alongside practical-oriented teaching. Final-year students will receive regular portfolio reviews and individual mentoring aligned with their specialisations, supported by dedicated workshops. Ahead of mid-term examinations the school targets broader syllabus coverage and at least two assignments per subject.`,
    workInProgress: [
      "Mid-Term Readiness: Faculty are supervising mid-term assignments and conducting catch-up sessions.",
      "Digital Portfolios: Students are building professional profiles on industry platforms.",
      "Faculty Upskilling: Faculty are advancing their skills through certifications and training programmes.",
      "Student Showcase: Student projects are featured on the internal website for visibility.",
    ],
    challenges: [
      "Network Issues: Connectivity problems disrupted academic and industry activities.",
      "Infrastructure Gaps: Labs, software and hardware need continuous upgrades to stay aligned with industry standards.",
      "Result Delays: Delayed declaration of examination results continues to affect academic planning.",
    ],
    suggestions: [
      "Declare examination results on time to better support academic progression.",
      "Strengthen internal network infrastructure for reliable connectivity and resource sharing.",
      "Regularly upgrade labs, software and classroom facilities to enhance teaching and learning.",
    ],
  },
}));

const CAMPUS: [string, number, number, number][] = [
  ["SOA", 59, 64, 707], ["SOC", 50, 50, 321], ["SOM", 45, 65, 311],
  ["SOAPRE", 61, 67, 277], ["SOJMC", 67, 72, 262], ["AAFT ST", 60, 74, 217],
  ["SODM", 64, 55, 154], ["SOP", 79, 77, 160], ["SODSAI", 57, 65, 95],
  ["SOFA", 68, 60, 115], ["SODA", 52, 60, 28],
];

const deck: DeckData = {
  periodYear: 2026,
  periodMonth: 9,
  periodLabel: "Sept 2026",
  previousLabel: "Aug",
  currentLabel: "Sept",
  directorName: "Prof. (Dr) Manoj Kumar Agarwal",
  campusLabel: "Sec 16 Campus",
  logo: null,
  campusRows: CAMPUS.map(([schoolCode, previousAttendancePct, attendancePct, totalStudents]) => ({
    schoolCode, previousAttendancePct, attendancePct, totalStudents,
  })),
  campusAttendancePct: 65,
  campusTotalStudents: CAMPUS.reduce((sum, r) => sum + r[3], 0),
  schools,
};

const target = process.argv[2] ?? deckFileName(deck);
buildDeckPptx(deck)
  .then(async (buffer) => {
    await writeFile(target, buffer);
    console.log(`Wrote ${target} (${(buffer.length / 1024).toFixed(0)} KB, ${2 + schools.length * 2} slides)`);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
