"use client";

import type { Event, User } from "@prisma/client";

import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select, Textarea } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function EventForm({
  action,
  faculty,
  event,
  organizerIds = [],
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  faculty: Pick<User, "id" | "name">[];
  event?: Event;
  organizerIds?: string[];
}) {
  return (
    <FormShell
      action={action}
      footer={
        <LinkButton href={event ? `/events/${event.id}` : "/events"} variant="ghost">
          Cancel
        </LinkButton>
      }
    >
      {event ? <input type="hidden" name="id" value={event.id} /> : null}

      <FormGrid>
        <Field label="Event name">
          <Input name="name" defaultValue={event?.name} required />
        </Field>
        <Field label="Type">
          <Select name="type" defaultValue={event?.type ?? "DEPARTMENTAL"}>
            <option value="DEPARTMENTAL">Departmental</option>
            <option value="CAMPUS">Campus</option>
            <option value="EXTERNAL">External</option>
          </Select>
        </Field>
        <Field label="Category" hint="Workshop, Seminar, Competition, Fest…">
          <Input name="category" defaultValue={event?.category ?? ""} />
        </Field>
        <Field label="Venue">
          <Input name="venue" defaultValue={event?.venue ?? ""} />
        </Field>
        <Field label="Start date">
          <Input name="startDate" type="date" defaultValue={toDateInput(event?.startDate)} required />
        </Field>
        <Field label="End date" hint="Leave blank for a single-day event.">
          <Input name="endDate" type="date" defaultValue={toDateInput(event?.endDate)} />
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={event?.status ?? "PLANNED"}>
            <option value="PLANNED">Planned</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </Field>
        <Field label="Guest organisers" hint="Anyone without an account here.">
          <Input name="externalOrganizers" defaultValue={event?.externalOrganizers ?? ""} />
        </Field>
      </FormGrid>

      <Field label="Description">
        <Textarea name="description" defaultValue={event?.description ?? ""} />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">Faculty organisers</legend>
        <div className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
          {faculty.map((person) => (
            <label key={person.id} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="organizerIds"
                value={person.id}
                defaultChecked={organizerIds.includes(person.id)}
                className="h-4 w-4 rounded border-slate-300"
              />
              {person.name}
            </label>
          ))}
        </div>
      </fieldset>
    </FormShell>
  );
}
