import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Verification" };

export default async function VerificationPage() {
  await requirePermission("verification:view");

  return (
    <>
      <PageHeader
        title="Verification"
        description="Pending specialists, oldest case first. Claiming locks a case to one verifier until the decision or the lock timeout."
      />
      <EmptyState
        title="Queue connects in phase 2"
        description="Case list, document review and approve or reject decisions arrive with the verification API."
      />
    </>
  );
}
