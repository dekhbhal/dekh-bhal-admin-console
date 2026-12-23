"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { decideApproval } from "../actions";
import type { ApprovalRequest } from "../decide-permission";

export function ApprovalActions({
  request,
  canDecide,
}: {
  request: ApprovalRequest;
  canDecide: boolean;
}) {
  if (request.status !== "PENDING" || !canDecide) return null;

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
        onConfirm={(note) => decideApproval(request.id, "APPROVE", note || undefined)}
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
        onConfirm={(note) => decideApproval(request.id, "REJECT", note)}
      />
    </div>
  );
}
