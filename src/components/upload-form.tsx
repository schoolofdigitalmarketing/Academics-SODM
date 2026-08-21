"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { uploadAttachment } from "@/lib/actions/attachments";
import type { ActionState } from "@/lib/forms";
import { Button, FormError, Input } from "@/components/ui";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" disabled={pending}>
      {pending ? "Uploading…" : "Upload"}
    </Button>
  );
}

export function UploadForm({
  entityType,
  entityId,
  returnTo,
}: {
  entityType: string;
  entityId: string;
  returnTo: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(uploadAttachment, {});

  return (
    <form action={formAction} className="space-y-2">
      <FormError message={state.error} />
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="entityId" value={entityId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="flex flex-wrap items-center gap-2">
        <Input type="file" name="file" required className="max-w-xs" />
        <Submit />
      </div>
      <p className="text-xs text-slate-400">
        Up to 10 MB. Every file is copied to the department Google Drive as a backup.
      </p>
    </form>
  );
}
