import { deleteSlot } from "@/lib/actions/extras";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/rbac";
import { DeleteButton } from "@/components/delete-button";
import { Card, EmptyState, LinkButton, PageHeader, Select } from "@/components/ui";

import { SlotForm } from "./slot-form";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const;

/**
 * A plain weekly schedule per faculty member. Deliberately no clash detection —
 * the department wanted something to look at, not a scheduling engine.
 */
export default async function TimetablePage({
  searchParams,
}: {
  searchParams: Promise<{ faculty?: string }>;
}) {
  const user = await requireUser();
  const { faculty: facultyFilter } = await searchParams;

  const [faculty, subjects, slots] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.subject.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
    prisma.timetableSlot.findMany({
      where: { facultyId: facultyFilter || undefined },
      include: {
        faculty: { select: { name: true } },
        subject: { select: { name: true, code: true } },
      },
      orderBy: [{ day: "asc" }, { startTime: "asc" }],
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Timetable"
        description="Who is teaching what, and when."
        action={
          <LinkButton href="/academics/subjects" variant="secondary">
            Subjects
          </LinkButton>
        }
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <Select name="faculty" defaultValue={facultyFilter ?? ""} className="max-w-[220px]">
          <option value="">All faculty</option>
          {faculty.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
        <button
          type="submit"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Filter
        </button>
      </form>

      <div className="space-y-5">
        <SlotForm faculty={faculty} subjects={subjects} />

        {slots.length === 0 ? (
          <Card>
            <EmptyState message="No class slots added yet." />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {DAYS.map((day) => {
              const daySlots = slots.filter((slot) => slot.day === day);
              if (daySlots.length === 0) return null;

              return (
                <Card key={day} className="p-4">
                  <h2 className="mb-3 text-sm font-semibold text-slate-800">
                    {day.charAt(0) + day.slice(1).toLowerCase()}
                  </h2>
                  <ul className="space-y-2">
                    {daySlots.map((slot) => (
                      <li
                        key={slot.id}
                        className="flex items-start gap-3 rounded-lg border border-slate-200 px-3 py-2"
                      >
                        <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
                          {slot.startTime}–{slot.endTime}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {slot.subject ? `${slot.subject.code} — ${slot.subject.name}` : "Class"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {slot.faculty.name}
                            {slot.room ? ` · ${slot.room}` : ""}
                          </p>
                        </div>
                        {isAdmin(user) ? (
                          <DeleteButton
                            action={deleteSlot}
                            id={slot.id}
                            label="×"
                            confirmMessage="Remove this slot?"
                          />
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
