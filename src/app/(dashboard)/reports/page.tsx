import { Download, TriangleAlert } from "lucide-react";

import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { REPORTS } from "@/lib/reports";
import { Card, LinkButton, PageHeader, Table, Td } from "@/components/ui";

export default async function ReportsPage() {
  const user = await requireUser();
  const admin = isAdmin(user);

  const [counts, failedBackups] = await Promise.all([
    Promise.all([
      prisma.student.count(),
      prisma.event.count(),
      prisma.studentAchievement.count(),
      prisma.facultyAchievement.count(),
      prisma.mentorshipAssignment.count({ where: { isActive: true } }),
      prisma.placementRecord.count(),
    ]),
    // Anything the Drive mirror has not confirmed yet, so gaps are visible
    // rather than sitting silently in the database.
    prisma.attachment.findMany({
      where: { driveBackedUpAt: null },
      include: { uploadedBy: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
      take: 20,
    }),
  ]);

  const [students, events, achievements, facultyAchievements, activeMentorships, placements] =
    counts;

  return (
    <>
      <PageHeader
        title="Reports & export"
        description="Department totals, and one-click spreadsheets for annual and accreditation paperwork."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Students", value: students },
          { label: "Events", value: events },
          { label: "Student achievements", value: achievements },
          { label: "Faculty achievements", value: facultyAchievements },
          { label: "Active mentorships", value: activeMentorships },
          { label: "Placements", value: placements },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-xs uppercase tracking-wide text-slate-400">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-6 p-5">
        <h2 className="text-sm font-semibold text-slate-800">Export to Excel</h2>
        <p className="mt-1 mb-4 text-sm text-slate-500">
          {admin
            ? "Each export is a formatted .xlsx with filters ready on the header row. Special-care records are never exported."
            : "Exports are available to the HOD. Ask them if you need a spreadsheet."}
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(REPORTS).map(([key, report]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{report.label}</p>
                <p className="text-xs text-slate-500">{report.description}</p>
              </div>
              {admin ? (
                <a
                  href={`/api/export?report=${key}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" strokeWidth={1.8} />
                  Export
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      {admin ? (
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <TriangleAlert className="h-4 w-4 text-amber-500" strokeWidth={1.8} />
            Drive backup status
          </h2>

          {failedBackups.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              Every uploaded file has been copied to Google Drive.
            </p>
          ) : (
            <>
              <p className="mt-1 mb-3 text-sm text-slate-500">
                These files are stored in the platform but not yet confirmed in Drive. The nightly
                job retries them automatically.
              </p>
              <Table head={["File", "Module", "Uploaded", "By", "Last error"]}>
                {failedBackups.map((file) => (
                  <tr key={file.id}>
                    <Td className="font-medium text-slate-900">{file.fileName}</Td>
                    <Td>{file.entityType}</Td>
                    <Td className="whitespace-nowrap">{formatDate(file.createdAt)}</Td>
                    <Td>{file.uploadedBy.name}</Td>
                    <Td className="text-slate-500">{file.driveError ?? "Not attempted yet"}</Td>
                  </tr>
                ))}
              </Table>
            </>
          )}
        </Card>
      ) : (
        <Card className="p-5">
          <LinkButton href="/dashboard" variant="secondary">
            Back to dashboard
          </LinkButton>
        </Card>
      )}
    </>
  );
}
