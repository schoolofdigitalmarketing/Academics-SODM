import { notFound } from "next/navigation";
import Link from "next/link";

import { deleteStudent } from "@/lib/actions/students";
import { requireUser } from "@/lib/auth";
import { APPROVAL_TONE, formatDate, humanize } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { canAccessSpecialCare, isAdmin } from "@/lib/rbac";
import { Attachments } from "@/components/attachments";
import { DeleteButton } from "@/components/delete-button";
import { Badge, Card, LinkButton, PageHeader, Table, Td } from "@/components/ui";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-semibold text-slate-800">{title}</h2>
      {children}
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800">{value ?? "—"}</dd>
    </div>
  );
}

/**
 * One student, everything the department holds about them — the cross-module
 * hub the roster links into. Special-care flags appear here only as a pointer
 * for authorised staff; the notes themselves stay inside /special-care.
 */
export default async function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      batch: true,
      achievements: { include: { event: true }, orderBy: { date: "desc" } },
      mentorships: {
        include: { mentor: { select: { name: true } }, _count: { select: { meetingLogs: true } } },
        orderBy: { startDate: "desc" },
      },
      placements: { orderBy: { placementDate: "desc" } },
      alumniProfile: true,
    },
  });

  if (!student) notFound();

  const careCount = canAccessSpecialCare(user)
    ? await prisma.studentSpecialCare.count({
        where: { studentId: id, status: { not: "RESOLVED" } },
      })
    : null;

  return (
    <>
      <PageHeader
        title={student.name}
        description={`${student.rollNo} · ${student.batch.name}`}
        action={
          <div className="flex gap-2">
            <LinkButton href={`/students/${student.id}/edit`} variant="secondary">
              Edit
            </LinkButton>
            {isAdmin(user) ? (
              <DeleteButton
                action={deleteStudent}
                id={student.id}
                confirmMessage={`Delete ${student.name}? Their achievements, mentorship history and care records go too.`}
              />
            ) : null}
          </div>
        }
      />

      <div className="space-y-5">
        <Section title="Details">
          <dl className="grid gap-4 sm:grid-cols-3">
            <Detail label="Email" value={student.email} />
            <Detail label="Phone" value={student.phone} />
            <Detail label="Admission year" value={student.admissionYear} />
            <Detail label="Current semester" value={student.currentSemester} />
            <Detail label="Status" value={<Badge>{humanize(student.status)}</Badge>} />
            {careCount !== null && careCount > 0 ? (
              <Detail
                label="Special care"
                value={
                  <Link href="/special-care" className="text-brand-600 hover:underline">
                    <Badge tone="red">{careCount} open</Badge>
                  </Link>
                }
              />
            ) : null}
          </dl>
        </Section>

        <Section title="Achievements">
          {student.achievements.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing recorded yet.</p>
          ) : (
            <Table head={["Date", "Event / competition", "Level", "Position", "Status"]}>
              {student.achievements.map((a) => (
                <tr key={a.id}>
                  <Td>{formatDate(a.date)}</Td>
                  <Td>{a.event?.name ?? a.competitionName ?? "—"}</Td>
                  <Td>{humanize(a.level)}</Td>
                  <Td>{a.position ?? "—"}</Td>
                  <Td>
                    <Badge tone={APPROVAL_TONE[a.approvalStatus]}>{humanize(a.approvalStatus)}</Badge>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section title="Mentorship">
          {student.mentorships.length === 0 ? (
            <p className="text-sm text-slate-500">No mentor assigned yet.</p>
          ) : (
            <Table head={["Mentor", "From", "To", "Meetings", "Status"]}>
              {student.mentorships.map((m) => (
                <tr key={m.id}>
                  <Td className="font-medium text-slate-900">
                    <Link href={`/mentorship/${m.id}`} className="hover:text-brand-600 hover:underline">
                      {m.mentor.name}
                    </Link>
                  </Td>
                  <Td>{formatDate(m.startDate)}</Td>
                  <Td>{formatDate(m.endDate)}</Td>
                  <Td>{m._count.meetingLogs}</Td>
                  <Td>{m.isActive ? <Badge tone="green">Active</Badge> : <Badge>Ended</Badge>}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section title="Placements">
          {student.placements.length === 0 ? (
            <p className="text-sm text-slate-500">No placement records yet.</p>
          ) : (
            <Table head={["Company", "Role", "Type", "Package", "Date", "Status"]}>
              {student.placements.map((p) => (
                <tr key={p.id}>
                  <Td className="font-medium text-slate-900">{p.companyName}</Td>
                  <Td>{p.role}</Td>
                  <Td>{humanize(p.type)}</Td>
                  <Td>{p.packageCTC ?? "—"}</Td>
                  <Td>{formatDate(p.placementDate)}</Td>
                  <Td>
                    <Badge tone={p.status === "JOINED" ? "green" : p.status === "DECLINED" ? "slate" : "amber"}>
                      {humanize(p.status)}
                    </Badge>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        {student.alumniProfile ? (
          <Section title="Alumni">
            <dl className="grid gap-4 sm:grid-cols-3">
              <Detail label="Employer" value={student.alumniProfile.currentEmployer} />
              <Detail label="Designation" value={student.alumniProfile.designation} />
              <Detail label="Higher studies" value={student.alumniProfile.higherStudies} />
            </dl>
          </Section>
        ) : null}

        <Section title="Files">
          <Attachments entityType="Student" entityId={student.id} returnTo={`/students/${student.id}`} />
        </Section>
      </div>
    </>
  );
}
