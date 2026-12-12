"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

type MaskedFieldProps = {
  /** Value exactly as the API returned it, already masked. */
  value: string;
  label: string;
  canReveal: boolean;
  /** Calls the audited reveal endpoint. Omit until that endpoint exists. */
  onReveal?: () => Promise<string>;
};

export function MaskedField({ value, label, canReveal, onReveal }: MaskedFieldProps) {
  const [revealed, setRevealed] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!canReveal) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-sm">
        {value}
        <Lock className="size-3.5 text-muted-foreground" aria-label={`${label} is masked`} />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono text-sm">{revealed ?? value}</span>
      {revealed ? (
        <Button variant="ghost" size="xs" onClick={() => setRevealed(undefined)}>
          <EyeOff aria-hidden="true" />
          Hide
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          disabled={pending || !onReveal}
          title={onReveal ? `Reveal ${label}` : "Reveal is enabled when the audited API is connected"}
          onClick={() =>
            onReveal &&
            startTransition(async () => {
              try {
                setRevealed(await onReveal());
              } catch {
                setError("Reveal failed. Try again.");
              }
            })
          }
        >
          <Eye aria-hidden="true" />
          {pending ? "Revealing…" : "Reveal"}
        </Button>
      )}
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  );
}
