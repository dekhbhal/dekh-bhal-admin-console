"use client";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { retryPayout, retryRefund } from "../actions";

export function RetryButton({ kind, id }: { kind: "refund" | "payout"; id: string }) {
  return (
    <ConfirmDialog
      trigger={<Button size="xs" variant="outline">Retry</Button>}
      title={`Retry this ${kind}?`}
      description="Uses the original idempotency key, so the gateway can never pay twice."
      confirmLabel={`Retry ${kind}`}
      requireReason={false}
      onConfirm={() => (kind === "refund" ? retryRefund(id) : retryPayout(id))}
    />
  );
}
