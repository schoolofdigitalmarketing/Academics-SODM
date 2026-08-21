"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui";

function Inner({ label, confirmMessage }: { label: string; confirmMessage: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="danger"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      {pending ? "Deleting…" : label}
    </Button>
  );
}

export function DeleteButton({
  action,
  id,
  label = "Delete",
  confirmMessage = "Delete this record? This cannot be undone.",
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label?: string;
  confirmMessage?: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <Inner label={label} confirmMessage={confirmMessage} />
    </form>
  );
}
