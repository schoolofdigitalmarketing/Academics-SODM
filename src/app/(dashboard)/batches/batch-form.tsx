"use client";

import type { Batch } from "@prisma/client";

import type { ActionState } from "@/lib/forms";
import { Field, FormGrid, Input, LinkButton } from "@/components/ui";
import { FormShell } from "@/components/form-shell";

export function BatchForm({
  action,
  batch,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  batch?: Batch;
}) {
  const thisYear = new Date().getFullYear();

  return (
    <FormShell
      action={action}
      footer={
        <LinkButton href="/batches" variant="ghost">
          Cancel
        </LinkButton>
      }
    >
      {batch ? <input type="hidden" name="id" value={batch.id} /> : null}

      <FormGrid>
        <Field label="Batch name" hint="e.g. BBA-DM 2023-26">
          <Input name="name" defaultValue={batch?.name} required />
        </Field>
        <Field label="Programme">
          <Input name="program" defaultValue={batch?.program} placeholder="BBA Digital Marketing" required />
        </Field>
        <Field label="Start year">
          <Input name="startYear" type="number" defaultValue={batch?.startYear ?? thisYear} required />
        </Field>
        <Field label="End year">
          <Input name="endYear" type="number" defaultValue={batch?.endYear ?? thisYear + 3} required />
        </Field>
      </FormGrid>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={batch?.isActive ?? true}
          className="h-4 w-4 rounded border-slate-300"
        />
        Currently running
      </label>
    </FormShell>
  );
}
