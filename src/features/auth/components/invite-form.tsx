"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptInvite } from "../actions";

export function InviteForm({ token }: { token?: string }) {
  const [state, action, pending] = useActionState(acceptInvite, {});

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token ?? ""} />
      {!token ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          This link has no invite token. Open the link from your invitation email.
        </p>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={state.errors?.password ? true : undefined}
        />
        <p className="text-xs text-muted-foreground">Use at least 12 characters.</p>
        {state.errors?.password ? (
          <p className="text-sm text-destructive">{state.errors.password}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirm password</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={state.errors?.confirm ? true : undefined}
        />
        {state.errors?.confirm ? (
          <p className="text-sm text-destructive">{state.errors.confirm}</p>
        ) : null}
      </div>

      {state.error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={pending || !token}>
        {pending ? "Setting up…" : "Accept invite"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
