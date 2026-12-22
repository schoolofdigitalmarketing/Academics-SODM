"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { updateSchool } from "@/lib/actions/schools";
import type { ActionState } from "@/lib/forms";
import { Button, Input } from "@/components/ui";

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" disabled={pending} className="px-3 py-1.5">
      {pending ? "Saving…" : "Save"}
    </Button>
  );
}

/** One editable row of the school list. */
export function SchoolRowForm({
  school,
}: {
  school: {
    id: string;
    code: string;
    name: string;
    deckLabel: string;
    deckGroup: string;
    deckOrder: number;
    isActive: boolean;
  };
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateSchool, {});

  return (
    <form
      action={formAction}
      className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-[4rem_1.8fr_1fr_1fr_4.5rem_5rem_5rem] sm:items-center sm:border-0 sm:p-1"
    >
      <input type="hidden" name="id" value={school.id} />
      <span className="text-sm font-semibold text-slate-900">{school.code}</span>
      <Input name="name" defaultValue={school.name} aria-label={`${school.code} full name`} />
      <Input name="deckLabel" defaultValue={school.deckLabel} aria-label={`${school.code} slide tag`} />
      <Input
        name="deckGroup"
        defaultValue={school.deckGroup}
        aria-label={`${school.code} slide group`}
      />
      <Input
        name="deckOrder"
        type="number"
        min={0}
        defaultValue={school.deckOrder}
        aria-label={`${school.code} order`}
      />
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={school.isActive}
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        Active
      </label>
      <div className="flex items-center gap-2">
        <Save />
        {state.error ? <span className="text-xs text-red-600">{state.error}</span> : null}
      </div>
    </form>
  );
}
