"use client";

import Link from "next/link";
import { useActionState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acceptInvite } from "../actions";

export function InviteForm({ token }: { token?: string }) {
  const [state, action, pending] = useActionState(acceptInvite, {});

  if (state.enrollment) {
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm font-medium">Add Dekh-Bhal Admin to your authenticator app</p>
          <p className="text-sm text-muted-foreground">Scan this code with your authenticator app:</p>
          <div
            role="img"
            aria-label="Authenticator setup QR code"
            className="mx-auto w-fit rounded-lg bg-white p-3"
          >
            <QRCodeSVG value={state.enrollment.otpauthUri} size={180} />
          </div>
          <p className="rounded-md bg-muted/60 px-3 py-2 text-center text-xs">
            Or enter the setup key manually:{" "}
            <span className="font-mono">{state.enrollment.secret}</span>{" "}
            <Badge variant="outline">Shown once</Badge>
          </p>
          <p className="break-all text-center text-xs text-muted-foreground">
            Or open <span className="font-mono">{state.enrollment.otpauthUri}</span>
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Save your recovery codes</p>
          <p className="text-sm text-muted-foreground">
            Each code works once and this is the only time they are shown. Store them somewhere safe.
          </p>
          <ul className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted/40 p-3 font-mono text-xs">
            {state.enrollment.recoveryCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
        </div>
        <Button asChild className="w-full">
          <Link href="/login">Continue to sign in</Link>
        </Button>
      </div>
    );
  }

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
