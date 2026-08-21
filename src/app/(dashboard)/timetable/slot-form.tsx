"use client";

import { useActionState } from "react";

import { createSlot } from "@/lib/actions/extras";
import type { ActionState } from "@/lib/forms";
import { Card, Field, FormError, Input, Select } from "@/components/ui";
import { SubmitButton } from "@/components/form-shell";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"] as const;

export function SlotForm({
  faculty,
  subjects,
}: {
  faculty: { id: string; name: string }[];
  subjects: { id: string; name: string; code: string }[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(createSlot, {});

  return (
    <Card className="p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-800">Add a class slot</h2>
      <form action={formAction} className="space-y-4">
        <FormError message={state.error} />

        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Faculty">
            <Select name="facultyId" required>
              <option value="">Select…</option>
              {faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Subject">
            <Select name="subjectId">
              <option value="">—</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Day">
            <Select name="day" required>
              {DAYS.map((day) => (
                <option key={day} value={day}>
                  {day.charAt(0) + day.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Start">
            <Input name="startTime" type="time" required />
          </Field>
          <Field label="End">
            <Input name="endTime" type="time" required />
          </Field>
          <Field label="Room">
            <Input name="room" />
          </Field>
        </div>

        <SubmitButton label="Add slot" />
      </form>
    </Card>
  );
}
