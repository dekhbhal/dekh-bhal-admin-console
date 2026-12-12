"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { components } from "@/lib/api/schema";
import { decideApproval } from "../actions";

type ApprovalRequest = components["schemas"]["ApprovalRequest"];

export function ApprovalActions({ request }: { request: ApprovalRequest }) {
  if (request.status !== "PENDING" || !request.canDecide) return null;

  return (
    <div className="flex flex-wrap gap-1">
      <ConfirmDialog
        trigger={
          <Button size="xs" variant="outline">
            Approve
          </Button>
        }
        title="Approve this request?"
        description={request.summary}
        confirmLabel="Approve"
        requireReason={false}
        onConfirm={(note) => decideApproval(request.id, "approve", note || undefined)}
      />
      <ConfirmDialog
        trigger={
          <Button size="xs" variant="ghost">
            Reject
          </Button>
        }
        title="Reject this request?"
        description={request.summary}
        confirmLabel="Reject"
        destructive
        onConfirm={(note) => decideApproval(request.id, "reject", note)}
      />
    </div>
  );
}
