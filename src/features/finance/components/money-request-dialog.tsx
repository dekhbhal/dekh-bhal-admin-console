"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPayout, requestRefund } from "../actions";

const COPY = {
  refund: {
    label: "Request refund",
    title: "Request a refund",
    description: "Goes to Approvals for a second person with refund:approve. Refunds return at most what the client paid.",
    target: "Booking ID",
  },
  payout: {
    label: "Request payout",
    title: "Request a payout",
    description: "Goes to Approvals for a second person with payout:approve.",
    target: "Specialist ID",
  },
};

export function MoneyRequestDialog({ kind }: { kind: "refund" | "payout" }) {
  // One key per request: retries after an error reuse it, so the backend never creates two.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const copy = COPY[kind];
  const send = kind === "refund" ? requestRefund : requestPayout;

  return (
    <ConfirmDialog
      trigger={<Button size="sm">{copy.label}</Button>}
      title={copy.title}
      description={copy.description}
      confirmLabel="Send for approval"
      onConfirm={async (reason, form) => {
        const result = await send(String(form.get("targetId") ?? ""), String(form.get("amount") ?? ""), reason, idempotencyKey);
        if (!result.error) setIdempotencyKey(crypto.randomUUID());
        return result;
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${kind}-target`}>{copy.target}</Label>
        <Input id={`${kind}-target`} name="targetId" required className="font-mono" placeholder="UUID" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${kind}-amount`}>Amount (₹)</Label>
        <Input id={`${kind}-amount`} name="amount" required inputMode="decimal" pattern="\d+(\.\d{1,2})?" placeholder="120.00" />
      </div>
    </ConfirmDialog>
  );
}
