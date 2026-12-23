"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addPrice } from "../actions";
import { selectClass } from "@/lib/utils";
import { priceSchema } from "../schemas";


export function PriceForm({ subCategoryId }: { subCategoryId: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [unit, setUnit] = useState<"HOUR" | "VISIT" | "SHIFT">("VISIT");
  const [commission, setCommission] = useState("15");
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = priceSchema.safeParse({ amount, currency: currency.toUpperCase(), unit, commissionPercent: commission, effectiveFrom });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the price form.");
      return;
    }
    setError(undefined);
    setNotice(undefined);
    startTransition(async () => {
      const result = await addPrice(subCategoryId, {
        amount: parsed.data.amount,
        currency: parsed.data.currency,
        unit: parsed.data.unit,
        commissionPercent: parsed.data.commissionPercent,
        effectiveFrom: new Date(parsed.data.effectiveFrom).toISOString(),
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setNotice(result.message);
      setAmount("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4" aria-labelledby="price-form-title">
      <div>
        <h3 id="price-form-title" className="text-sm font-semibold">
          Add a price
        </h3>
        <p className="text-xs text-muted-foreground">
          Prices are append-only: a change adds a new row with an effective date and never overwrites the old one.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="space-y-1.5">
          <Label htmlFor="price-amount">Amount</Label>
          <Input id="price-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required placeholder="500.00" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price-currency">Currency</Label>
          <Input id="price-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} required maxLength={3} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price-unit">Unit</Label>
          <select id="price-unit" className={selectClass} value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
            <option value="HOUR">HOUR</option>
            <option value="VISIT">VISIT</option>
            <option value="SHIFT">SHIFT</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price-commission">Commission %</Label>
          <Input id="price-commission" inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="price-effective">Effective from</Label>
          <Input id="price-effective" type="datetime-local" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} required />
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Adding…" : "Add price"}
      </Button>
    </form>
  );
}
