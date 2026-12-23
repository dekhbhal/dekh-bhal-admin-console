"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
import { Textarea } from "@/components/ui/textarea";
import type { components } from "@/lib/api/schema";
import { createSubCategory, updateSubCategory } from "../actions";
import { subCategorySchema } from "../schemas";

type Sub = components["schemas"]["SubCategoryResponse"];

export function SubDialog({
  categoryId,
  sub,
}: {
  categoryId: number;
  sub?: Sub;
}) {
  const router = useRouter();
  const editing = !!sub;
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(sub?.code ?? "");
  const [name, setName] = useState(sub?.name ?? "");
  const [description, setDescription] = useState(sub?.description ?? "");
  const [duration, setDuration] = useState(sub?.durationMinutes ? String(sub.durationMinutes) : "");
  const [active, setActive] = useState(sub?.active ?? false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = subCategorySchema.safeParse({
      code,
      name,
      description: description.trim() || undefined,
      durationMinutes: duration === "" ? null : Number(duration),
      active,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setError(undefined);
    startTransition(async () => {
      const input: components["schemas"]["SubCategoryRequest"] = {
        code: parsed.data.code,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        durationMinutes: parsed.data.durationMinutes ?? null,
        active: parsed.data.active,
      };
      const result = editing
        ? await updateSubCategory(sub.id, input)
        : await createSubCategory(categoryId, input);
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="xs" variant="outline">
          {editing ? "Edit" : "Add sub-category"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit sub-category" : "Add a sub-category"}</DialogTitle>
          <DialogDescription>
            The price sits on the sub-category. A sub-category needs a current price before it can be active.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={submit}>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sub-code">Code</Label>
              <Input id="sub-code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={40} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sub-duration">Duration (minutes)</Label>
              <Input id="sub-duration" type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sub-name">Name</Label>
            <Input id="sub-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sub-desc">Description</Label>
            <Textarea id="sub-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Active (needs a current price)
          </label>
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
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : editing ? "Save sub-category" : "Create sub-category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
