"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { components } from "@/lib/api/schema";
import { confirmMfa, startMfaEnrollment, type EnrollmentState } from "../actions";

type Enrollment = components["schemas"]["MfaEnrollment"];

export function MfaSetup({ next, mock }: { next: string; mock: boolean }) {
  const [state, action, pending] = useActionState(confirmMfa, {});
  const [enrollment, setEnrollment] = useState<Enrollment>();
  const [startError, setStartError] = useState<string>();
  const [starting, startTransition] = useTransition();

  function start(result: EnrollmentState) {
    if (result.ok) setEnrollment(result.enrollment);
    else setStartError(result.error);
  }

  if (state.recoveryCodes) {
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm font-medium">Save your recovery codes</p>
          <p className="text-sm text-muted-foreground">
            Each code works once and this is the only time they are shown. Store them somewhere safe, not in this
            browser.
          </p>
          <ul className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted/40 p-3 font-mono text-xs">
            {state.recoveryCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
        </div>
        <Button asChild className="w-full">
          <Link href={next}>Continue to the console</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ol className="space-y-4 text-sm">
        <li className="space-y-2">
          <p className="font-medium">1. Add Dekh-Bhal Admin to your authenticator app</p>
          {enrollment ? (
            <div className="space-y-2 rounded-lg border bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">
                Setup key: <span className="font-mono">{enrollment.secret}</span>{" "}
                <Badge variant="outline">Shown once</Badge>
              </p>
              <p className="break-all text-xs text-muted-foreground">
                Or open <span className="font-mono">{enrollment.otpauthUri}</span>
              </p>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={starting}
              onClick={() =>
                startTransition(async () => {
                  setStartError(undefined);
                  start(await startMfaEnrollment());
                })
              }
            >
              {starting ? "Preparing…" : "Show setup key"}
            </Button>
          )}
          {startError ? (
            <p role="alert" className="text-sm text-destructive">
              {startError}
            </p>
          ) : null}
        </li>

        <li className="space-y-2">
          <p className="font-medium">2. Confirm a code</p>
          <form action={action} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="code">Authenticator code</Label>
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                required
                disabled={!enrollment}
                aria-invalid={state.errors?.code ? true : undefined}
                aria-describedby="setup-code-help"
              />
              <p id="setup-code-help" className="text-xs text-muted-foreground">
                {mock ? "Local mock API: enter 123456." : "Enter the current 6-digit code from the app."}
              </p>
              {state.errors?.code ? (
                <p role="alert" className="text-sm text-destructive">
                  {state.errors.code}
                </p>
              ) : null}
            </div>
            {state.error ? (
              <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {state.error}
              </p>
            ) : null}
            <Button type="submit" disabled={!enrollment || pending}>
              {pending ? "Confirming…" : "Confirm and finish"}
            </Button>
          </form>
        </li>
      </ol>
    </div>
  );
}
