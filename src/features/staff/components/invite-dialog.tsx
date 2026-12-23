"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { components } from "@/lib/api/schema";
import { createStaffInvite } from "../actions";

type Role = components["schemas"]["RoleResponse"];

export function InviteDialog({ roles }: { roles: Role[] }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string[]>(roles[0] ? [roles[0].id] : []);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [inviteToken, setInviteToken] = useState<string>();
  const [pending, startTransition] = useTransition();

  function reset() {
    setEmail("");
    setName("");
    setSelected(roles[0] ? [roles[0].id] : []);
    setError(undefined);
    setNotice(undefined);
    setInviteToken(undefined);
  }

  function toggle(roleId: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, roleId] : current.filter((id) => id !== roleId)));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await createStaffInvite(email.trim(), name.trim(), selected);
      if (result.error) {
        setError(result.error);
        return;
      }
      setNotice(result.message ?? "Invite created.");
      setInviteToken(result.inviteToken);
      setEmail("");
      setName("");
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">Invite staff</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a staff member</DialogTitle>
          <DialogDescription>
            The invite expires after 72 hours. Share the link below with the new staff member.
          </DialogDescription>
        </DialogHeader>

        {notice ? (
          <div className="space-y-3">
            <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm">
              {notice}
            </p>
            {inviteToken ? (
              <p className="break-all rounded-md border bg-muted/40 px-3 py-2 font-mono text-xs">
                /accept-invite?token={inviteToken}
                <span className="block font-sans text-muted-foreground">Shown once — copy it now.</span>
              </p>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button">Done</Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form className="space-y-3" onSubmit={submit}>
            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Work email</Label>
              <Input
                id="invite-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">Full name</Label>
              <Input
                id="invite-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Roles</legend>
              {roles.map((role) => (
                <label key={role.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-primary"
                    checked={selected.includes(role.id)}
                    onChange={(event) => toggle(role.id, event.target.checked)}
                  />
                  <span>
                    <span className="font-medium">{role.name}</span>
                    <span className="block text-xs text-muted-foreground">{role.description}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={pending || !email.trim() || !name.trim() || selected.length === 0}>
                {pending ? "Sending…" : "Create invite"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
