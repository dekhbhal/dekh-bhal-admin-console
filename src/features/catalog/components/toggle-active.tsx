"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { setCategoryActive, setSubCategoryActive } from "../actions";

export function ToggleActive({
  kind,
  id,
  active,
  label,
}: {
  kind: "category" | "sub";
  id: number;
  active: boolean;
  label: string;
}) {
  const router = useRouter();
  const action = kind === "category" ? setCategoryActive : setSubCategoryActive;

  return (
    <ConfirmDialog
      trigger={
        <Button size="xs" variant={active ? "ghost" : "outline"}>
          {active ? "Deactivate" : "Activate"}
        </Button>
      }
      title={active ? `Deactivate ${label}?` : `Activate ${label}?`}
      description={
        active
          ? "It leaves the bookable catalog but history is kept. Items are deactivated, never deleted."
          : "It becomes available again. Sub-categories still need their own active state and price."
      }
      confirmLabel={active ? "Deactivate" : "Activate"}
      requireReason={false}
      destructive={active}
      onConfirm={async () => {
        const result = await action(id, !active);
        if (!result.error) router.refresh();
        return result;
      }}
    />
  );
}
