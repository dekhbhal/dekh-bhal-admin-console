"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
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
import type { components } from "@/lib/api/schema";
import { disableStaff, updateStaffRoles } from "../actions";

type StaffUser = components["schemas"]["StaffResponse"];
type Role = components["schemas"]["RoleResponse"];

export function StaffRowActions({ staff, roles }: { staff: StaffUser; roles: Role[] }) {
  if (staff.status === "DISABLED") {
    return <span className="text-xs text-muted-foreground">Disabled</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      <RoleDialog staff={staff} roles={roles} />
      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="xs">
            Disable
          </Button>
        }
        title={`Disable ${staff.name}?`}
        description="Existing sessions are revoked at once. This action is written to the audit log."
        confirmLabel="Disable account"
        requireReason={false}
        destructive
        onConfirm={() => disableStaff(staff.id)}
      />
    </div>
  );
}

function RoleDialog({ staff, roles }: { staff: StaffUser; roles: Role[] }) {
  const initial = roles.filter((role) => staff.roles.includes(role.name)).map((role) => role.id);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function toggle(roleId: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, roleId] : current.filter((id) => id !== roleId)));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await updateStaffRoles(staff.id, selected);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSelected(initial);
          setError(undefined);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="xs">
          Roles
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change roles</DialogTitle>
          <DialogDescription>
            Replaces every role for {staff.name}. You can only grant permissions you already hold.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={submit}>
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
            <Button type="submit" disabled={pending || selected.length === 0}>
              {pending ? "Saving…" : "Save roles"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
