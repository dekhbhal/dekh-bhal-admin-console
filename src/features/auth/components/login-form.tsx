"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "../actions";

type LoginFormProps = {
  mock: boolean;
  next?: string;
};

export function LoginForm({ mock, next }: LoginFormProps) {
  const [state, action, pending] = useActionState(login, {});

  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="space-y-1.5">
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={mock ? "sa@dekhbhal.test" : undefined}
          required
          aria-invalid={state.errors?.email ? true : undefined}
          aria-describedby={state.errors?.email ? "email-error" : undefined}
        />
        {state.errors?.email ? (
          <p id="email-error" className="text-sm text-destructive">
            {state.errors.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={state.errors?.password ? true : undefined}
          aria-describedby={state.errors?.password ? "password-error" : undefined}
        />
        {state.errors?.password ? (
          <p id="password-error" className="text-sm text-destructive">
            {state.errors.password}
          </p>
        ) : null}
      </div>

      {mock ? (
        <p className="rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          Local mock API. Use any seeded account, for example <span className="font-mono">sa@dekhbhal.test</span>{" "}
          with <span className="font-mono">preview-pass-123</span>. Every account accepts{" "}
          <span className="font-mono">123456</span> as its authenticator code.
        </p>
      ) : null}

      {state.error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Checking…" : "Continue"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Have an invite? <Link href="/accept-invite" className="text-primary hover:underline">Accept it</Link>
      </p>
    </form>
  );
}
