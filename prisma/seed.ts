/**
 * Demo data for development and for exercising access control before real
 * users exist. Safe to re-run: it clears the tables it seeds first.
 *
 *   npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { seedDeck } from "./seed-deck";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "sodm12345";

function daysFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log("Clearing existing data…");
  // Order matters: children before parents.
  await prisma.specialCareFollowUp.deleteMany();
  await prisma.studentSpecialCare.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.sessionDelivery.deleteMany();
  await prisma.sessionPlan.deleteMany();
  await prisma.timetableSlot.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.mentorshipMeetingLog.deleteMany();
  await prisma.mentorshipAssignment.deleteMany();
  await prisma.studentAchievement.deleteMany();
  await prisma.facultyAchievement.deleteMany();
  await prisma.eventOrganizer.deleteMany();
  await prisma.event.deleteMany();
  await prisma.placementRecord.deleteMany();
  await prisma.alumniProfile.deleteMany();
  await prisma.student.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.deckGroupOverride.deleteMany();
  await prisma.monthlyDeck.deleteMany();
  await prisma.facultyProductivity.deleteMany();
  await prisma.monthlyReport.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.school.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  console.log("Creating users…");
  const hod = await prisma.user.create({
    data: {
      name: "Dr. Anjali Verma",
      email: "hod@sodm.test",
      passwordHash,
      role: "ADMIN",
      designation: "Head of Department",
      specialCareAccess: true,
    },
  });

  // Faculty with the counsellor flag — proves special-care access is grantable
  // without promoting someone to admin.
  const counsellor = await prisma.user.create({
    data: {
      name: "Prof. Rahul Menon",
      email: "counsellor@sodm.test",
      passwordHash,
      role: "FACULTY",
      designation: "Associate Professor & Student Counsellor",
      specialCareAccess: true,
    },
  });

  const faculty1 = await prisma.user.create({
    data: {
      name: "Prof. Sneha Kapoor",
      email: "faculty1@sodm.test",
      passwordHash,
      role: "FACULTY",
      designation: "Assistant Professor",
    },
  });

  const faculty2 = await prisma.user.create({
    data: {
      name: "Prof. Imran Sheikh",
      email: "faculty2@sodm.test",
      passwordHash,
      role: "FACULTY",
      designation: "Assistant Professor",
    },
  });

  console.log("Creating batches and students…");
  const batch2023 = await prisma.batch.create({
    data: {
      name: "BBA-DM 2023-26",
      program: "BBA Digital Marketing",
      startYear: 2023,
      endYear: 2026,
    },
  });

  const batch2021 = await prisma.batch.create({
    data: {
      name: "BBA-DM 2021-24",
      program: "BBA Digital Marketing",
      startYear: 2021,
      endYear: 2024,
      isActive: false,
    },
  });

  const currentNames = [
    "Aarav Sharma",
    "Diya Patel",
    "Kabir Nair",
    "Ishita Rao",
    "Rohan Gupta",
    "Meera Joshi",
    "Arjun Reddy",
  ];

  const students = await Promise.all(
    currentNames.map((name, index) =>
      prisma.student.create({
        data: {
          rollNo: `DM23${String(index + 1).padStart(3, "0")}`,
          name,
          email: `${name.split(" ")[0]!.toLowerCase()}@student.sodm.test`,
          phone: `98${String(10000000 + index * 137).slice(0, 8)}`,
          batchId: batch2023.id,
          currentSemester: 5,
          admissionYear: 2023,
        },
      }),
    ),
  );

  const graduates = await Promise.all(
    ["Nikhil Bose", "Tara Iyer"].map((name, index) =>
      prisma.student.create({
        data: {
          rollNo: `DM21${String(index + 1).padStart(3, "0")}`,
          name,
          email: `${name.split(" ")[0]!.toLowerCase()}@student.sodm.test`,
          batchId: batch2021.id,
          currentSemester: 6,
          admissionYear: 2021,
          status: "GRADUATED",
        },
      }),
    ),
  );

  console.log("Creating events and achievements…");
  const fest = await prisma.event.create({
    data: {
      name: "DigiFest 2026",
      type: "DEPARTMENTAL",
      category: "Fest",
      startDate: daysFromNow(-30),
      endDate: daysFromNow(-28),
      venue: "Main Auditorium",
      description: "Annual departmental festival with campaign and content competitions.",
      status: "COMPLETED",
      approvalStatus: "APPROVED",
      createdById: faculty1.id,
      organizers: { create: [{ userId: faculty1.id }, { userId: faculty2.id }] },
    },
  });

  const workshop = await prisma.event.create({
    data: {
      name: "SEO Masterclass",
      type: "CAMPUS",
      category: "Workshop",
      startDate: daysFromNow(14),
      venue: "Lab 3",
      description: "Hands-on technical SEO session with an industry guest.",
      status: "PLANNED",
      externalOrganizers: "Ms. Priya Desai (Zoho)",
      createdById: faculty2.id,
      organizers: { create: [{ userId: faculty2.id }] },
    },
  });

  await prisma.studentAchievement.createMany({
    data: [
      {
        studentId: students[0]!.id,
        eventId: fest.id,
        level: "WINNER",
        position: "1st Prize — Campaign Pitch",
        date: daysFromNow(-28),
        approvalStatus: "APPROVED",
        recordedById: faculty1.id,
      },
      {
        studentId: students[1]!.id,
        eventId: fest.id,
        level: "RUNNER_UP",
        position: "2nd Prize — Content Reel",
        date: daysFromNow(-28),
        approvalStatus: "APPROVED",
        recordedById: faculty1.id,
      },
      {
        studentId: students[2]!.id,
        eventId: fest.id,
        level: "PARTICIPANT",
        date: daysFromNow(-28),
        recordedById: faculty1.id,
      },
      {
        studentId: students[3]!.id,
        competitionName: "National Digital Marketing Hackathon",
        level: "WINNER",
        position: "Gold",
        date: daysFromNow(-60),
        remarks: "External competition hosted by IIM Bangalore.",
        recordedById: faculty2.id,
      },
    ],
  });

  await prisma.facultyAchievement.createMany({
    data: [
      {
        userId: faculty1.id,
        type: "PUBLICATION",
        title: "Attribution Models in Multi-Channel Campaigns",
        issuingOrg: "Journal of Digital Marketing Research",
        date: daysFromNow(-120),
        approvalStatus: "APPROVED",
      },
      {
        userId: faculty2.id,
        type: "CERTIFICATION",
        title: "Google Analytics 4 Certification",
        issuingOrg: "Google",
        date: daysFromNow(-45),
      },
      {
        userId: counsellor.id,
        type: "TRAINING",
        title: "Student Counselling & Mental Health First Aid",
        issuingOrg: "AAFT Faculty Development Centre",
        date: daysFromNow(-90),
        approvalStatus: "APPROVED",
      },
    ],
  });

  console.log("Creating mentorship…");
  for (const [index, student] of students.slice(0, 4).entries()) {
    const mentor = index % 2 === 0 ? faculty1 : counsellor;
    const assignment = await prisma.mentorshipAssignment.create({
      data: { mentorId: mentor.id, studentId: student.id, startDate: daysFromNow(-180) },
    });

    await prisma.mentorshipMeetingLog.create({
      data: {
        assignmentId: assignment.id,
        meetingDate: daysFromNow(-20 - index),
        notes: "Reviewed mid-semester performance and internship plans.",
        progressSummary: index === 0 ? "Improving steadily." : "Attendance needs attention.",
        actionItems: "Share portfolio draft before the next meeting.",
        nextMeetingDate: daysFromNow(10),
        recordedById: mentor.id,
      },
    });
  }

  console.log("Creating subjects, session plans and delivery…");
  const seo = await prisma.subject.create({
    data: {
      name: "Search Engine Optimisation",
      code: "DM501",
      batchId: batch2023.id,
      semester: 5,
      facultyId: faculty1.id,
    },
  });

  const analytics = await prisma.subject.create({
    data: {
      name: "Marketing Analytics",
      code: "DM502",
      batchId: batch2023.id,
      semester: 5,
      facultyId: faculty2.id,
    },
  });

  // A deliberate mix of on-time, delayed, ahead, skipped and not-yet-logged so
  // the variance report has something real to show.
  const plan: {
    topic: string;
    unit: string;
    plannedOffset: number;
    actualOffset: number | null | "skipped";
  }[] = [
    { topic: "Crawling & Indexing", unit: "Unit 1", plannedOffset: -40, actualOffset: -40 },
    { topic: "Keyword Research", unit: "Unit 1", plannedOffset: -33, actualOffset: -31 },
    { topic: "On-page Optimisation", unit: "Unit 2", plannedOffset: -26, actualOffset: -12 },
    { topic: "Technical SEO Audit", unit: "Unit 2", plannedOffset: -19, actualOffset: -33 },
    { topic: "Link Building", unit: "Unit 3", plannedOffset: -12, actualOffset: "skipped" },
    { topic: "Local SEO", unit: "Unit 3", plannedOffset: -5, actualOffset: null },
    { topic: "SEO Reporting", unit: "Unit 4", plannedOffset: 7, actualOffset: null },
  ];

  for (const [index, entry] of plan.entries()) {
    const sessionPlan = await prisma.sessionPlan.create({
      data: {
        subjectId: seo.id,
        sessionNumber: index + 1,
        topic: entry.topic,
        unit: entry.unit,
        plannedDate: daysFromNow(entry.plannedOffset),
      },
    });

    if (entry.actualOffset === null) continue;

    if (entry.actualOffset === "skipped") {
      await prisma.sessionDelivery.create({
        data: {
          sessionPlanId: sessionPlan.id,
          actualDate: daysFromNow(entry.plannedOffset),
          topicCovered: entry.topic,
          status: "SKIPPED",
          remarks: "Cancelled — guest lecture clashed.",
          recordedById: faculty1.id,
        },
      });
      continue;
    }

    const drift = entry.actualOffset - entry.plannedOffset;
    await prisma.sessionDelivery.create({
      data: {
        sessionPlanId: sessionPlan.id,
        actualDate: daysFromNow(entry.actualOffset),
        topicCovered: entry.topic,
        status: drift > 7 ? "DELAYED" : drift < -7 ? "AHEAD" : "ON_TRACK",
        remarks: drift > 7 ? "Pushed back after the fest." : null,
        recordedById: faculty1.id,
      },
    });
  }

  await prisma.sessionPlan.createMany({
    data: [
      {
        subjectId: analytics.id,
        sessionNumber: 1,
        topic: "Introduction to GA4",
        unit: "Unit 1",
        plannedDate: daysFromNow(-38),
      },
      {
        subjectId: analytics.id,
        sessionNumber: 2,
        topic: "Events & Conversions",
        unit: "Unit 1",
        plannedDate: daysFromNow(-31),
      },
    ],
  });

  console.log("Creating timetable…");
  await prisma.timetableSlot.createMany({
    data: [
      { facultyId: faculty1.id, subjectId: seo.id, day: "MONDAY", startTime: "09:30", endTime: "10:30", room: "Lab 3" },
      { facultyId: faculty1.id, subjectId: seo.id, day: "WEDNESDAY", startTime: "09:30", endTime: "10:30", room: "Lab 3" },
      { facultyId: faculty2.id, subjectId: analytics.id, day: "TUESDAY", startTime: "11:00", endTime: "12:00", room: "Room 201" },
    ],
  });

  console.log("Creating placements and alumni…");
  await prisma.placementRecord.createMany({
    data: [
      {
        studentId: graduates[0]!.id,
        companyName: "Dentsu Creative",
        role: "Performance Marketing Executive",
        type: "FULL_TIME",
        packageCTC: "6.5 LPA",
        placementDate: daysFromNow(-200),
        status: "JOINED",
      },
      {
        studentId: students[0]!.id,
        companyName: "Zomato",
        role: "Social Media Intern",
        type: "INTERNSHIP",
        packageCTC: "₹20,000/month",
        placementDate: daysFromNow(-15),
        status: "OFFERED",
      },
    ],
  });

  await prisma.alumniProfile.create({
    data: {
      studentId: graduates[0]!.id,
      currentEmployer: "Dentsu Creative",
      designation: "Performance Marketing Executive",
      contactEmail: "nikhil.bose@example.com",
      linkedIn: "https://linkedin.com/in/example",
    },
  });

  await prisma.alumniProfile.create({
    data: {
      studentId: graduates[1]!.id,
      higherStudies: "MBA (Marketing), Symbiosis Pune",
      contactEmail: "tara.iyer@example.com",
    },
  });

  console.log("Creating special care records…");
  const care = await prisma.studentSpecialCare.create({
    data: {
      studentId: students[4]!.id,
      category: "ACADEMIC",
      description:
        "Attendance has dropped below 60% this semester and two internal assessments were missed. Family is aware.",
      severity: "HIGH",
      status: "OPEN",
      flaggedById: counsellor.id,
      flaggedDate: daysFromNow(-25),
    },
  });

  await prisma.specialCareFollowUp.create({
    data: {
      careRecordId: care.id,
      actionDate: daysFromNow(-18),
      actionTaken: "Met the student and their mentor; agreed a catch-up plan for the missed assessments.",
      nextSteps: "Review attendance again at the end of the month.",
      followUpById: counsellor.id,
    },
  });

  await prisma.studentSpecialCare.create({
    data: {
      studentId: students[5]!.id,
      category: "HEALTH",
      description: "Recovering from surgery; needs extended deadlines until the end of the month.",
      severity: "MEDIUM",
      status: "MONITORING",
      flaggedById: hod.id,
      flaggedDate: daysFromNow(-12),
    },
  });

  // The campus-wide layer: the 11 schools, the Director, the deans and a full
  // September 2026 month for the deck.
  const deck = await seedDeck(prisma);

  console.log("\nSeeded. Sign in with any of these (password: %s):", DEMO_PASSWORD);
  console.table([
    { email: deck.director, role: "Director (campus-wide)", specialCare: "no" },
    { email: hod.email, role: "HOD / Admin · SODM dean", specialCare: "yes" },
    { email: counsellor.email, role: "Faculty (counsellor)", specialCare: "yes" },
    { email: faculty1.email, role: "Faculty", specialCare: "no" },
    { email: faculty2.email, role: "Faculty", specialCare: "no" },
    { email: "dean.<code>@aaft.test", role: `Dean × ${deck.deans.length}`, specialCare: "no" },
  ]);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
