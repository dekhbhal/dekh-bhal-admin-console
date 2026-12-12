"use client";

import { useState, useTransition, type ReactNode } from "react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MIN_REASON = 3;

type ConfirmDialogProps = {
  trigger: ReactNode;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  requireReason?: boolean;
  destructive?: boolean;
  onConfirm: (reason: string) => Promise<{ error?: string } | void>;
};

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  requireReason = true,
  destructive = false,
  onConfirm,
}: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function reset() {
    setReason("");
    setError(undefined);
  }

  function submit() {
    const trimmed = reason.trim();
    if (requireReason && trimmed.length < MIN_REASON) {
      setError(`Add a reason of at least ${MIN_REASON} characters.`);
      return;
    }
    setError(undefined);
    startTransition(async () => {
      const result = await onConfirm(trimmed);
      if (result?.error) {
        setError(result.error);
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
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {requireReason ? (
            <div className="space-y-1.5">
              <Label htmlFor="confirm-reason">Reason</Label>
              <Textarea
                id="confirm-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Recorded in the audit log"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "confirm-reason-error" : undefined}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">This reason is written to the audit log.</p>
            </div>
          ) : null}
          {error ? (
            <p id="confirm-reason-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant={destructive ? "destructive" : "default"}
              disabled={pending || (requireReason && reason.trim().length < MIN_REASON)}
            >
              {pending ? "Working…" : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
