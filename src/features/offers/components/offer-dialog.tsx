"use client";

import { TriangleAlert } from "lucide-react";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { selectClass } from "@/lib/utils";
import { createOffer } from "../actions";
import { commissionShortfalls } from "../commission";
import { offerSchema } from "../schemas";

type Category = components["schemas"]["CategoryResponse"];

const num = (value: FormDataEntryValue | null) => (value == null || value === "" ? null : Number(value));
const iso = (value: FormDataEntryValue | null) => {
  const time = value ? Date.parse(String(value)) : Number.NaN; // datetime-local is the browser's local time
  return Number.isNaN(time) ? "" : new Date(time).toISOString();
};

function readForm(form: FormData) {
  const scope = String(form.get("scope") ?? "");
  return {
    code: String(form.get("code") ?? ""),
    name: String(form.get("name") ?? ""),
    discountType: String(form.get("discountType") ?? "PERCENT") as "PERCENT" | "FLAT",
    discountValue: num(form.get("discountValue")) ?? Number.NaN,
    maxDiscountAmount: num(form.get("maxDiscountAmount")),
    minOrderAmount: num(form.get("minOrderAmount")) ?? 0,
    categoryId: scope.startsWith("c:") ? Number(scope.slice(2)) : null,
    subServiceId: scope.startsWith("s:") ? Number(scope.slice(2)) : null,
    audience: String(form.get("audience") ?? "ALL") as "ALL" | "NEW_USER",
    validFrom: iso(form.get("validFrom")),
    validTo: iso(form.get("validTo")),
    totalLimit: num(form.get("totalLimit")),
    perUserLimit: num(form.get("perUserLimit")),
  };
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function OfferDialog({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [shortfalls, setShortfalls] = useState<ReturnType<typeof commissionShortfalls>>([]);
  const [pending, startTransition] = useTransition();

  function recheck(form: HTMLFormElement) {
    setShortfalls(commissionShortfalls(readForm(new FormData(form)), categories));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = offerSchema.safeParse(readForm(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await createOffer(parsed.data);
        if (result.error) return setError(result.error);
        setOpen(false);
      } catch {
        setError("The request could not be sent. The admin API may be unavailable; try again.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(undefined);
          setShortfalls([]);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">Create offer</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create offer</DialogTitle>
          <DialogDescription>
            The backend calculates every discount. Once an offer is redeemed its value is locked: pause it and create a new one.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit} onChange={(event) => recheck(event.currentTarget)} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="offer-name" label="Name">
              <Input id="offer-name" name="name" required maxLength={120} />
            </Field>
            <Field id="offer-code" label="Code" hint="Leave blank for an automatic offer.">
              <Input id="offer-code" name="code" maxLength={40} className="font-mono uppercase" />
            </Field>
            <Field id="offer-type" label="Discount type">
              <select id="offer-type" name="discountType" className={selectClass} defaultValue="PERCENT">
                <option value="PERCENT">Percent</option>
                <option value="FLAT">Flat amount (₹)</option>
              </select>
            </Field>
            <Field id="offer-value" label="Discount value">
              <Input id="offer-value" name="discountValue" type="number" min="0" step="0.01" required />
            </Field>
            <Field id="offer-max" label="Maximum discount (₹)" hint="Optional cap for percent offers.">
              <Input id="offer-max" name="maxDiscountAmount" type="number" min="0" step="0.01" />
            </Field>
            <Field id="offer-min" label="Minimum order (₹)">
              <Input id="offer-min" name="minOrderAmount" type="number" min="0" step="0.01" defaultValue="0" />
            </Field>
            <Field id="offer-scope" label="Applies to">
              <select id="offer-scope" name="scope" className={selectClass} defaultValue="">
                <option value="">All services</option>
                {categories.map((category) => (
                  <optgroup key={category.id} label={category.name}>
                    <option value={`c:${category.id}`}>All of {category.name}</option>
                    {category.subCategories.map((sub) => (
                      <option key={sub.id} value={`s:${sub.id}`}>
                        {sub.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field id="offer-audience" label="Audience">
              <select id="offer-audience" name="audience" className={selectClass} defaultValue="ALL">
                <option value="ALL">All users</option>
                <option value="NEW_USER">New users only</option>
              </select>
            </Field>
            <Field id="offer-from" label="Valid from">
              <Input id="offer-from" name="validFrom" type="datetime-local" required />
            </Field>
            <Field id="offer-to" label="Valid to">
              <Input id="offer-to" name="validTo" type="datetime-local" required />
            </Field>
            <Field id="offer-total" label="Total limit" hint="Blank for unlimited.">
              <Input id="offer-total" name="totalLimit" type="number" min="1" step="1" />
            </Field>
            <Field id="offer-per-user" label="Per-user limit" hint="Blank for unlimited.">
              <Input id="offer-per-user" name="perUserLimit" type="number" min="1" step="1" />
            </Field>
          </div>

          {shortfalls.length > 0 ? (
            <Alert>
              <TriangleAlert aria-hidden="true" />
              <AlertTitle>Discount exceeds platform commission</AlertTitle>
              <AlertDescription>
                The platform loses money on {shortfalls.map((hit) => `${hit.name} (₹${hit.discount.toFixed(2)} off vs ₹${hit.commission.toFixed(2)} commission)`).join(", ")}. You can still create it.
              </AlertDescription>
            </Alert>
          ) : null}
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
              {pending ? "Creating…" : "Create offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
