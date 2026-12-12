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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { components } from "@/lib/api/schema";
import { updateStaffRoles, updateStaffStatus } from "../actions";

type StaffUser = components["schemas"]["StaffUser"];
type Role = components["schemas"]["Role"];

export function StaffRowActions({ staff, roles }: { staff: StaffUser; roles: Role[] }) {
  const nextStatus = staff.status === "DISABLED" ? "ACTIVE" : "DISABLED";

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap gap-1">
        <RoleDialog staff={staff} roles={roles} />
        <ConfirmDialog
          trigger={
            <Button variant={nextStatus === "DISABLED" ? "ghost" : "outline"} size="xs">
              {nextStatus === "DISABLED" ? "Disable" : "Re-enable"}
            </Button>
          }
          title={nextStatus === "DISABLED" ? `Disable ${staff.name}?` : `Re-enable ${staff.name}?`}
          description={
            nextStatus === "DISABLED"
              ? "Existing sessions are revoked at once. The reason is written to the audit log."
              : "The account can sign in again after re-enabling. The reason is written to the audit log."
          }
          confirmLabel={nextStatus === "DISABLED" ? "Disable account" : "Re-enable account"}
          destructive={nextStatus === "DISABLED"}
          onConfirm={(reason) => updateStaffStatus(staff.id, nextStatus, reason)}
        />
      </div>
    </div>
  );
}

function RoleDialog({ staff, roles }: { staff: StaffUser; roles: Role[] }) {
  const [open, setOpen] = useState(false);
  const [roleId, setRoleId] = useState(staff.roles[0]?.roleId ?? roles[0]?.id ?? "");
  const [expiresAt, setExpiresAt] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();

  function reset() {
    setError(undefined);
    setNotice(undefined);
    setReason("");
    setExpiresAt("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 3) {
      setError("Add a reason of at least 3 characters.");
      return;
    }
    setError(undefined);
    startTransition(async () => {
      const result = await updateStaffRoles(
        staff.id,
        roleId,
        expiresAt ? `${expiresAt}T23:59:59.999Z` : null,
        reason.trim(),
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.message) {
        setNotice(result.message);
        return;
      }
      setOpen(false);
      reset();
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
        <Button variant="ghost" size="xs">
          Roles
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change roles</DialogTitle>
          <DialogDescription>
            Replaces every role for {staff.name}. Granting Super Admin needs a second approver.
          </DialogDescription>
        </DialogHeader>

        {notice ? (
          <div className="space-y-3">
            <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm">
              {notice}
            </p>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button">Done</Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form className="space-y-3" onSubmit={submit}>
            <div className="space-y-1.5">
              <Label htmlFor={`role-${staff.id}`}>Role</Label>
              <select
                id={`role-${staff.id}`}
                value={roleId}
                onChange={(event) => setRoleId(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                required
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`expires-${staff.id}`}>Access expires (optional)</Label>
              <Input
                id={`expires-${staff.id}`}
                type="date"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`role-reason-${staff.id}`}>Reason</Label>
              <Textarea
                id={`role-reason-${staff.id}`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Recorded in the audit log"
                required
              />
            </div>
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
              <Button type="submit" disabled={pending || reason.trim().length < 3}>
                {pending ? "Saving…" : "Save role"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
