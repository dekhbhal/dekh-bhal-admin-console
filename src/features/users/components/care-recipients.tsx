"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { components } from "@/lib/api/schema";

type Recipient = components["schemas"]["CareRecipientResponse"];

const FIELDS: [keyof Recipient, string][] = [
  ["dob", "Date of birth"],
  ["gender", "Gender"],
  ["relationship", "Relationship"],
  ["categoryTag", "Care type"],
  ["medicalNotes", "Medical notes"],
  ["allergies", "Allergies"],
  ["mobilityStatus", "Mobility"],
  ["emergencyContactName", "Emergency contact"],
  ["emergencyContactPhone", "Emergency phone"],
];

/** Shows care recipients exactly as received (masked); reveal goes through the audited API. */
export function CareRecipients({
  recipients,
  canReveal,
  onReveal,
}: {
  recipients: Recipient[];
  canReveal: boolean;
  onReveal: () => Promise<Recipient[]>;
}) {
  const [revealed, setRevealed] = useState<Recipient[]>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const shown = revealed ?? recipients;

  if (recipients.length === 0) return <p className="text-sm text-muted-foreground">No care recipients on this account.</p>;

  return (
    <div className="space-y-3">
      {canReveal ? (
        <div className="flex items-center gap-2">
          {revealed ? (
            <Button size="xs" variant="ghost" onClick={() => setRevealed(undefined)}>
              <EyeOff aria-hidden="true" />
              Hide details
            </Button>
          ) : (
            <Button
              size="xs"
              variant="outline"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setError(undefined);
                  try {
                    setRevealed(await onReveal());
                  } catch {
                    setError("Reveal failed. Try again.");
                  }
                })
              }
            >
              <Eye aria-hidden="true" />
              {pending ? "Revealing…" : "Reveal care details"}
            </Button>
          )}
          <span className="text-xs text-muted-foreground">Each reveal is written to the audit log.</span>
          {error ? (
            <span role="alert" className="text-xs text-destructive">
              {error}
            </span>
          ) : null}
        </div>
      ) : null}
      {shown.map((recipient) => (
        <article key={recipient.id} className="rounded-lg border p-3">
          <h3 className="mb-2 text-sm font-medium">{recipient.fullName}</h3>
          <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
            {FIELDS.map(([key, label]) => (
              <div key={key} className="flex gap-2">
                <dt className="w-32 shrink-0 text-muted-foreground">{label}</dt>
                <dd className="font-mono text-xs leading-5">{recipient[key] ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  );
}
