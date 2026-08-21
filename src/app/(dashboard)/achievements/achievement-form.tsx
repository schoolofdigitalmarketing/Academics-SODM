"use client";

import type { Event, Student, StudentAchievement } from "@prisma/client";

import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select, Textarea } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

type StudentOption = Pick<Student, "id" | "name" | "rollNo"> & { batch: { name: string } };

export function AchievementForm({
  action,
  students,
  events,
  achievement,
  defaultEventId,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  students: StudentOption[];
  events: Pick<Event, "id" | "name">[];
  achievement?: StudentAchievement;
  defaultEventId?: string;
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton
          href={achievement ? `/achievements/${achievement.id}` : "/achievements"}
          variant="ghost"
        >
          Cancel
        </LinkButton>
      }
    >
      {achievement ? <input type="hidden" name="id" value={achievement.id} /> : null}

      <FormGrid>
        <Field label="Student">
          <Select name="studentId" defaultValue={achievement?.studentId} required>
            <option value="">Select a student…</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.rollNo} — {s.name} ({s.batch.name})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Event" hint="Leave blank for an external competition.">
          <Select name="eventId" defaultValue={achievement?.eventId ?? defaultEventId ?? ""}>
            <option value="">Not a tracked event</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="External competition" hint="Only if no event was picked above.">
          <Input name="competitionName" defaultValue={achievement?.competitionName ?? ""} />
        </Field>
        <Field label="Level">
          <Select name="level" defaultValue={achievement?.level ?? "PARTICIPANT"}>
            <option value="WINNER">Winner</option>
            <option value="RUNNER_UP">Runner up</option>
            <option value="PARTICIPANT">Participant</option>
            <option value="CERTIFICATE">Certificate</option>
          </Select>
        </Field>
        <Field label="Position" hint="e.g. 1st Prize, Best Campaign">
          <Input name="position" defaultValue={achievement?.position ?? ""} />
        </Field>
        <Field label="Date">
          <Input name="date" type="date" defaultValue={toDateInput(achievement?.date)} required />
        </Field>
      </FormGrid>

      <Field label="Remarks">
        <Textarea name="remarks" defaultValue={achievement?.remarks ?? ""} rows={3} />
      </Field>
    </FormShell>
  );
}
