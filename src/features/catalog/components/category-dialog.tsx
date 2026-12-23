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
import { createCategory, updateCategory } from "../actions";
import { categorySchema } from "../schemas";

type Category = components["schemas"]["CategoryResponse"];

export function CategoryDialog({ category }: { category?: Category }) {
  const router = useRouter();
  const editing = !!category;
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(category?.code ?? "");
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [requiresLicense, setRequiresLicense] = useState(category?.requiresLicense ?? false);
  const [displayOrder, setDisplayOrder] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = categorySchema.safeParse({
      code,
      name,
      description: description.trim() || undefined,
      requiresLicense,
      displayOrder: displayOrder === "" ? null : Number(displayOrder),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setError(undefined);
    startTransition(async () => {
      const input: components["schemas"]["CategoryRequest"] = {
        code: parsed.data.code,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        icon: category?.icon ?? null,
        requiresLicense: parsed.data.requiresLicense,
        displayOrder: parsed.data.displayOrder ?? null,
        basePricePaise: null,
        priceUnit: null,
      };
      const result = editing
        ? await updateCategory(category.id, input)
        : await createCategory(input);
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
        <Button size={editing ? "xs" : "sm"} variant={editing ? "outline" : "default"}>
          {editing ? "Edit" : "Add category"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit category" : "Add a category"}</DialogTitle>
          <DialogDescription>Names are unique across the catalog. Categories are deactivated, never deleted.</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={submit}>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cat-code">Code</Label>
              <Input id="cat-code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={40} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-order">Display order</Label>
              <Input id="cat-order" type="number" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Name</Label>
            <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={requiresLicense}
              onChange={(e) => setRequiresLicense(e.target.checked)}
            />
            Requires a license or certificate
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
              {pending ? "Saving…" : editing ? "Save category" : "Create category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
