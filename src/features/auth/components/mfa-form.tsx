"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { verifyMfa } from "../actions";

type MfaFormProps = {
  mock: boolean;
  next?: string;
};

export function MfaForm({ mock, next }: MfaFormProps) {
  const [state, action, pending] = useActionState(verifyMfa, {});

  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="space-y-1.5">
        <Label htmlFor="code">Authentication code</Label>
        <Input
          id="code"
          name="code"
          autoComplete="one-time-code"
          placeholder="123456"
          autoFocus
          required
          aria-invalid={state.errors?.code ? true : undefined}
          aria-describedby="code-help"
        />
        <p id="code-help" className="text-xs text-muted-foreground">
          Enter the 6-digit code from your authenticator app, or one of your recovery codes.
        </p>
        {state.errors?.code ? (
          <p role="alert" className="text-sm text-destructive">
            {state.errors.code}
          </p>
        ) : null}
      </div>

      {mock ? (
        <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          Local mock API: enter <span className="font-mono">123456</span>, or a seeded recovery code.
        </p>
      ) : null}

      {state.error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Verifying…" : "Verify and sign in"}
      </Button>

      <p className="text-center text-sm">
        <Link href="/login" className="text-muted-foreground hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
