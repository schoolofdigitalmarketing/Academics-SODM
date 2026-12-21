-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'RETURNED');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'DIRECTOR';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "schoolId" TEXT;

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "deckLabel" TEXT NOT NULL,
    "deckGroup" TEXT NOT NULL,
    "deckOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyReport" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "periodMonth" INTEGER NOT NULL,
    "syllabusCoveragePct" INTEGER NOT NULL DEFAULT 0,
    "assignmentPct" INTEGER NOT NULL DEFAULT 0,
    "attendancePct" INTEGER NOT NULL DEFAULT 0,
    "internalAssessmentPct" INTEGER NOT NULL DEFAULT 0,
    "totalStudents" INTEGER NOT NULL DEFAULT 0,
    "degreeStudents" INTEGER NOT NULL DEFAULT 0,
    "diplomaStudents" INTEGER NOT NULL DEFAULT 0,
    "certificateStudents" INTEGER NOT NULL DEFAULT 0,
    "teachingCount" INTEGER NOT NULL DEFAULT 0,
    "labAssistantCount" INTEGER NOT NULL DEFAULT 0,
    "visitingCount" INTEGER NOT NULL DEFAULT 0,
    "focusAreas" TEXT NOT NULL DEFAULT '',
    "workInProgress" TEXT NOT NULL DEFAULT '',
    "challenges" TEXT NOT NULL DEFAULT '',
    "suggestions" TEXT NOT NULL DEFAULT '',
    "status" "ReportStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "submittedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacultyProductivity" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "facultyName" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "previousPct" INTEGER NOT NULL DEFAULT 0,
    "currentPct" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FacultyProductivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyDeck" (
    "id" TEXT NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "periodMonth" INTEGER NOT NULL,
    "directorName" TEXT,
    "campusLabel" TEXT,
    "campusAttendanceOverride" INTEGER,
    "lockedAt" TIMESTAMP(3),
    "lockedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeckGroupOverride" (
    "id" TEXT NOT NULL,
    "deckId" TEXT NOT NULL,
    "deckGroup" TEXT NOT NULL,
    "syllabusCoveragePct" INTEGER,
    "assignmentPct" INTEGER,
    "attendancePct" INTEGER,
    "internalAssessmentPct" INTEGER,

    CONSTRAINT "DeckGroupOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "logoBlobUrl" TEXT,
    "logoMimeType" TEXT,
    "directorName" TEXT,
    "campusLabel" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "School_code_key" ON "School"("code");

-- CreateIndex
CREATE INDEX "School_deckOrder_idx" ON "School"("deckOrder");

-- CreateIndex
CREATE INDEX "MonthlyReport_periodYear_periodMonth_idx" ON "MonthlyReport"("periodYear", "periodMonth");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyReport_schoolId_periodYear_periodMonth_key" ON "MonthlyReport"("schoolId", "periodYear", "periodMonth");

-- CreateIndex
CREATE INDEX "FacultyProductivity_reportId_idx" ON "FacultyProductivity"("reportId");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyDeck_periodYear_periodMonth_key" ON "MonthlyDeck"("periodYear", "periodMonth");

-- CreateIndex
CREATE UNIQUE INDEX "DeckGroupOverride_deckId_deckGroup_key" ON "DeckGroupOverride"("deckId", "deckGroup");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyReport" ADD CONSTRAINT "MonthlyReport_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyReport" ADD CONSTRAINT "MonthlyReport_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyProductivity" ADD CONSTRAINT "FacultyProductivity_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "MonthlyReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyDeck" ADD CONSTRAINT "MonthlyDeck_lockedById_fkey" FOREIGN KEY ("lockedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeckGroupOverride" ADD CONSTRAINT "DeckGroupOverride_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "MonthlyDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
