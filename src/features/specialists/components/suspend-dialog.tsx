"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { reinstateSpecialist, requestSuspension, suspendSpecialist } from "../actions";

export type SuspendMode = "suspend" | "reinstate" | "request";

const COPY: Record<SuspendMode, { label: string; title: string; description: string; confirm: string }> = {
  suspend: {
    label: "Suspend",
    title: "Suspend this specialist?",
    description: "Suspension blocks job offers without changing document history. The reason is mandatory and audited.",
    confirm: "Suspend specialist",
  },
  reinstate: {
    label: "Reinstate",
    title: "Reinstate this specialist?",
    description: "Lifts the suspension override. Document-derived eligibility rules still apply.",
    confirm: "Reinstate specialist",
  },
  request: {
    label: "Request suspension",
    title: "Request a suspension?",
    description: "Your request goes to Approvals for a second person with specialist:suspend to decide.",
    confirm: "Send request",
  },
};

export function SuspendDialog({
  specialistId,
  specialistName,
  mode,
}: {
  specialistId: string;
  specialistName: string;
  mode: SuspendMode;
}) {
  const copy = COPY[mode];
  return (
    <ConfirmDialog
      trigger={
        <Button size="xs" variant={mode === "suspend" ? "ghost" : "outline"}>
          {copy.label}
        </Button>
      }
      title={`${copy.title} (${specialistName})`}
      description={copy.description}
      confirmLabel={copy.confirm}
      destructive={mode === "suspend"}
      onConfirm={async (reason) => {
        if (mode === "suspend") return suspendSpecialist(specialistId, reason);
        if (mode === "reinstate") return reinstateSpecialist(specialistId, reason);
        return requestSuspension(specialistId, specialistName, reason);
      }}
    />
  );
}
