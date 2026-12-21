"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { clearLogo, saveBranding } from "@/lib/actions/branding";
import type { ActionState } from "@/lib/forms";
import { Button, Card, Field, FormError, Input } from "@/components/ui";

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save branding"}
    </Button>
  );
}

function Remove() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" disabled={pending}>
      {pending ? "Removing…" : "Remove logo"}
    </Button>
  );
}

export function BrandingForm({
  directorName,
  campusLabel,
  logoUrl,
}: {
  directorName: string;
  campusLabel: string;
  logoUrl: string | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveBranding, {});
  const [clearState, clearAction] = useActionState<ActionState, FormData>(
    async () => clearLogo(),
    {},
  );

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <form action={formAction} className="space-y-5">
          <FormError message={state.error} />
          {state.ok ? (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              Saved.
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Director name" hint="Prints as “Presented By : …” on the title slide.">
              <Input name="directorName" defaultValue={directorName} />
            </Field>
            <Field label="Campus label" hint="Prints in the campus footer, e.g. “Sec 16 Campus”.">
              <Input name="campusLabel" defaultValue={campusLabel} />
            </Field>
          </div>

          <Field
            label="AAFT logo"
            hint="PNG or JPEG, up to 2 MB. Without one the deck prints an AAFT text mark instead."
          >
            <Input name="logo" type="file" accept="image/png,image/jpeg" className="py-1.5" />
          </Field>

          <div className="border-t border-slate-100 pt-4">
            <Save />
          </div>
        </form>
      </Card>

      {logoUrl ? (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- a Blob URL on an admin page; next/image would need a remote pattern for no gain */}
            <img
              src={logoUrl}
              alt="Current AAFT logo"
              className="h-12 w-auto rounded border border-slate-200 bg-white p-1"
            />
            <p className="text-sm text-slate-500">This is the logo the deck is using.</p>
          </div>
          <form action={clearAction}>
            <Remove />
          </form>
          {clearState.error ? (
            <span className="text-xs text-red-600">{clearState.error}</span>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
