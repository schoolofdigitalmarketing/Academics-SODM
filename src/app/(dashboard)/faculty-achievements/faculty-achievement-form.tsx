"use client";

import type { FacultyAchievement } from "@prisma/client";

import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton, Select, Textarea } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function FacultyAchievementForm({
  action,
  faculty,
  currentUserId,
  canRecordForOthers,
  achievement,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  faculty: { id: string; name: string }[];
  currentUserId: string;
  canRecordForOthers: boolean;
  achievement?: FacultyAchievement;
}) {
  const selected = achievement?.userId ?? currentUserId;

  return (
    <FormShell
      action={action}
      footer={
        <LinkButton
          href={achievement ? `/faculty-achievements/${achievement.id}` : "/faculty-achievements"}
          variant="ghost"
        >
          Cancel
        </LinkButton>
      }
    >
      {achievement ? <input type="hidden" name="id" value={achievement.id} /> : null}

      <FormGrid>
        <Field
          label="Faculty member"
          hint={canRecordForOthers ? undefined : "Faculty record achievements under their own name."}
        >
          {canRecordForOthers ? (
            <Select name="userId" defaultValue={selected} required>
              {faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          ) : (
            <>
              <input type="hidden" name="userId" value={currentUserId} />
              <Input value={faculty.find((f) => f.id === currentUserId)?.name ?? ""} disabled />
            </>
          )}
        </Field>
        <Field label="Type">
          <Select name="type" defaultValue={achievement?.type ?? "PUBLICATION"}>
            <option value="PUBLICATION">Publication</option>
            <option value="AWARD">Award</option>
            <option value="CERTIFICATION">Certification</option>
            <option value="TRAINING">Training attended</option>
          </Select>
        </Field>
        <Field label="Title">
          <Input name="title" defaultValue={achievement?.title} required />
        </Field>
        <Field label="Issuing body / publisher">
          <Input name="issuingOrg" defaultValue={achievement?.issuingOrg ?? ""} />
        </Field>
        <Field label="Date">
          <Input name="date" type="date" defaultValue={toDateInput(achievement?.date)} required />
        </Field>
        <Field label="Link" hint="DOI, certificate URL — optional.">
          <Input name="link" type="url" defaultValue={achievement?.link ?? ""} />
        </Field>
      </FormGrid>

      <Field label="Description">
        <Textarea name="description" defaultValue={achievement?.description ?? ""} rows={3} />
      </Field>
    </FormShell>
  );
}
