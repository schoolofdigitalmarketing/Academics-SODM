import "server-only";

import { prisma } from "@/lib/prisma";
import { formatDate, humanize } from "@/lib/format";

/**
 * Every exportable dataset in one place, each flattened to plain rows so the
 * Excel writer stays dumb. Special care is deliberately absent — that data
 * never leaves the restricted module in a spreadsheet.
 */
export const REPORTS = {
  students: {
    label: "Students (batch-wise)",
    description: "The full roster with batch, semester and status.",
  },
  achievements: {
    label: "Student achievements",
    description: "Participation, wins and certificates with approval status.",
  },
  facultyAchievements: {
    label: "Faculty achievements",
    description: "Publications, awards, certifications and training.",
  },
  events: {
    label: "Events",
    description: "Departmental and campus events with organisers.",
  },
  mentorship: {
    label: "Mentorship",
    description: "Mentor–mentee pairings and how often they have met.",
  },
  delivery: {
    label: "Session plan vs delivery",
    description: "Planned sessions against actual delivery, with variance.",
  },
  placements: {
    label: "Placements & internships",
    description: "Offers, joins and internships per student.",
  },
  alumni: {
    label: "Alumni",
    description: "Graduated students and where they went next.",
  },
} as const;

export type ReportKey = keyof typeof REPORTS;

export function isReportKey(value: string): value is ReportKey {
  return value in REPORTS;
}

export async function buildReport(key: ReportKey): Promise<Record<string, string | number>[]> {
  switch (key) {
    case "students": {
      const rows = await prisma.student.findMany({
        include: { batch: true },
        orderBy: [{ batch: { startYear: "desc" } }, { rollNo: "asc" }],
      });
      return rows.map((s) => ({
        "Roll no": s.rollNo,
        Name: s.name,
        Batch: s.batch.name,
        Programme: s.batch.program,
        Semester: s.currentSemester ?? "",
        "Admission year": s.admissionYear,
        Email: s.email ?? "",
        Phone: s.phone ?? "",
        Status: humanize(s.status),
      }));
    }

    case "achievements": {
      const rows = await prisma.studentAchievement.findMany({
        include: { student: { include: { batch: true } }, event: true },
        orderBy: { date: "desc" },
      });
      return rows.map((a) => ({
        Date: formatDate(a.date),
        "Roll no": a.student.rollNo,
        Student: a.student.name,
        Batch: a.student.batch.name,
        "Event / competition": a.event?.name ?? a.competitionName ?? "",
        Level: humanize(a.level),
        Position: a.position ?? "",
        Approval: humanize(a.approvalStatus),
        Remarks: a.remarks ?? "",
      }));
    }

    case "facultyAchievements": {
      const rows = await prisma.facultyAchievement.findMany({
        include: { user: true },
        orderBy: { date: "desc" },
      });
      return rows.map((a) => ({
        Date: formatDate(a.date),
        Faculty: a.user.name,
        Designation: a.user.designation ?? "",
        Type: humanize(a.type),
        Title: a.title,
        "Issuing body": a.issuingOrg ?? "",
        Link: a.link ?? "",
        Approval: humanize(a.approvalStatus),
      }));
    }

    case "events": {
      const rows = await prisma.event.findMany({
        include: {
          organizers: { include: { user: true } },
          _count: { select: { achievements: true } },
        },
        orderBy: { startDate: "desc" },
      });
      return rows.map((e) => ({
        "Start date": formatDate(e.startDate),
        "End date": e.endDate ? formatDate(e.endDate) : "",
        Name: e.name,
        Type: humanize(e.type),
        Category: e.category ?? "",
        Venue: e.venue ?? "",
        Organisers: e.organizers.map((o) => o.user.name).join(", "),
        "Guest organisers": e.externalOrganizers ?? "",
        "Student achievements": e._count.achievements,
        Status: humanize(e.status),
        Approval: humanize(e.approvalStatus),
      }));
    }

    case "mentorship": {
      const rows = await prisma.mentorshipAssignment.findMany({
        include: {
          mentor: true,
          student: { include: { batch: true } },
          _count: { select: { meetingLogs: true } },
          meetingLogs: { orderBy: { meetingDate: "desc" }, take: 1 },
        },
        orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      });
      return rows.map((m) => ({
        "Roll no": m.student.rollNo,
        Student: m.student.name,
        Batch: m.student.batch.name,
        Mentor: m.mentor.name,
        Since: formatDate(m.startDate),
        Until: m.endDate ? formatDate(m.endDate) : "",
        "Meetings logged": m._count.meetingLogs,
        "Last met": m.meetingLogs[0] ? formatDate(m.meetingLogs[0].meetingDate) : "",
        Status: m.isActive ? "Active" : "Ended",
      }));
    }

    case "delivery": {
      const rows = await prisma.sessionPlan.findMany({
        include: {
          delivery: true,
          subject: { include: { batch: true, faculty: true } },
        },
        orderBy: [{ subject: { code: "asc" } }, { sessionNumber: "asc" }],
      });
      return rows.map((p) => ({
        Subject: `${p.subject.code} — ${p.subject.name}`,
        Batch: p.subject.batch.name,
        Semester: p.subject.semester,
        Faculty: p.subject.faculty?.name ?? "",
        "Session #": p.sessionNumber,
        Unit: p.unit ?? "",
        "Planned topic": p.topic,
        "Planned date": formatDate(p.plannedDate),
        "Actual date": p.delivery ? formatDate(p.delivery.actualDate) : "",
        "Topic covered": p.delivery?.topicCovered ?? "",
        Variance: p.delivery ? humanize(p.delivery.status) : "Not logged",
        Remarks: p.delivery?.remarks ?? "",
      }));
    }

    case "placements": {
      const rows = await prisma.placementRecord.findMany({
        include: { student: { include: { batch: true } } },
        orderBy: { placementDate: "desc" },
      });
      return rows.map((p) => ({
        Date: formatDate(p.placementDate),
        "Roll no": p.student.rollNo,
        Student: p.student.name,
        Batch: p.student.batch.name,
        Company: p.companyName,
        Role: p.role,
        Type: humanize(p.type),
        Package: p.packageCTC ?? "",
        Status: humanize(p.status),
      }));
    }

    case "alumni": {
      const rows = await prisma.student.findMany({
        where: { status: "GRADUATED" },
        include: { batch: true, alumniProfile: true },
        orderBy: [{ batch: { endYear: "desc" } }, { name: "asc" }],
      });
      return rows.map((s) => ({
        "Roll no": s.rollNo,
        Name: s.name,
        Batch: s.batch.name,
        "Graduated in": s.batch.endYear,
        Employer: s.alumniProfile?.currentEmployer ?? "",
        Designation: s.alumniProfile?.designation ?? "",
        "Higher studies": s.alumniProfile?.higherStudies ?? "",
        Email: s.alumniProfile?.contactEmail ?? s.email ?? "",
        LinkedIn: s.alumniProfile?.linkedIn ?? "",
      }));
    }
  }
}
