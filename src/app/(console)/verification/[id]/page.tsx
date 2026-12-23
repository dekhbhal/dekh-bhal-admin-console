import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SuspendDialog } from "@/features/specialists/components/suspend-dialog";
import { ClaimButton } from "@/features/verification/components/claim-button";
import { DocumentCard } from "@/features/verification/components/document-card";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatDateTime, isInPast } from "@/lib/format";

export const metadata: Metadata = { title: "Review workspace" };

const STATUS_VARIANT: Record<string, "secondary" | "outline" | "destructive"> = {
  SUSPENDED: "destructive",
  ELIGIBLE: "secondary",
  IN_REVIEW: "outline",
};

export default async function CasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requirePermission("verification:view");
  const result = await loadPage(adminApi.verificationCase(session.token, id));
  if (result.problem) {
    if (result.problem.status === 404) notFound();
    return (
      <>
        <PageHeader title="Review workspace" description="This specialist case could not be loaded." />
        <ApiProblemState problem={result.problem} title="Could not load this case" />
      </>
    );
  }

  const kase = result.data;
  const canDecide = hasPermission(session.permissions, "verification:decide");
  const claimedByMe = kase.claimedBy === session.id;
  const claimExpired = isInPast(kase.claimExpiresAt);
  const canClaim = !claimedByMe && (!kase.claimedBy || claimExpired);
  const suspended = kase.onboardingStatus === "SUSPENDED";
  const canSuspend = hasPermission(session.permissions, "specialist:suspend");
  const canRequestSuspension =
    !canSuspend && hasPermission(session.permissions, "specialist:suspend_request");

  const currentDocs = kase.documents.filter((doc) => doc.current);
  const tier1 = currentDocs.filter((doc) => doc.tier === 1);
  const tier2 = currentDocs.filter((doc) => doc.tier === 2);
  const approved = (docs: typeof tier1) => docs.filter((doc) => doc.status === "APPROVED").length;
  const tier1Complete = tier1.length > 0 && approved(tier1) === tier1.length;

  return (
    <>
      <div className="mb-4">
        <Button variant="ghost" size="xs" asChild>
          <Link href="/verification">← Back to queue</Link>
        </Button>
      </div>
      <PageHeader
        title={kase.specialistName}
        description="Decide each document on its own — eligibility follows from document status. There is no whole-specialist approval."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATUS_VARIANT[kase.onboardingStatus] ?? "outline"}>
              {kase.onboardingStatus}
            </Badge>
            {canSuspend ? (
              <SuspendDialog
                specialistId={kase.specialistId}
                specialistName={kase.specialistName}
                mode={suspended ? "reinstate" : "suspend"}
              />
            ) : canRequestSuspension && !suspended ? (
              <SuspendDialog
                specialistId={kase.specialistId}
                specialistName={kase.specialistName}
                mode="request"
              />
            ) : null}
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
        {claimedByMe ? (
          <p>
            You claimed this case
            {kase.claimExpiresAt ? ` until ${formatDateTime(kase.claimExpiresAt)}` : ""}. Decisions are unlocked
            while the claim is yours.
          </p>
        ) : kase.claimedBy ? (
          <p>
            Claimed by <span className="font-mono text-xs">{kase.claimedBy.slice(0, 8)}</span>
            {kase.claimExpiresAt ? ` until ${formatDateTime(kase.claimExpiresAt)}` : ""}. You can review, but
            decisions need the claim.
          </p>
        ) : (
          <p className="text-muted-foreground">Unclaimed — claim the case to lock it to you and unlock decisions.</p>
        )}
        {canDecide && canClaim ? <ClaimButton specialistId={kase.specialistId} /> : null}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          {[...currentDocs]
            .sort((a, b) => a.tier - b.tier || a.docTypeName.localeCompare(b.docTypeName))
            .map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                specialistId={kase.specialistId}
                canDecide={canDecide && claimedByMe && doc.status === "PENDING"}
              />
            ))}
          {kase.documents.filter((doc) => !doc.current).length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold">Superseded documents</h2>
              {kase.documents
                .filter((doc) => !doc.current)
                .map((doc) => (
                  <DocumentCard key={doc.id} document={doc} specialistId={kase.specialistId} canDecide={false} />
                ))}
            </div>
          ) : null}
        </div>

        <aside className="space-y-3 rounded-lg border bg-card p-4" aria-labelledby="checklist">
          <h2 id="checklist" className="text-sm font-semibold">
            Checklist
          </h2>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center justify-between">
              <span>Tier 1 documents</span>
              <span className="tabular">
                {approved(tier1)}/{tier1.length} approved
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>Tier 2 documents</span>
              <span className="tabular">
                {approved(tier2)}/{tier2.length} approved
              </span>
            </li>
          </ul>
          <p className="text-xs text-muted-foreground">
            {tier1Complete
              ? "Tier 1 complete — eligible for jobs once in an approved category. Tier 2 approval unlocks each specific category."
              : "The specialist becomes eligible once every current Tier 1 document is approved."}
          </p>
          <dl className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
            <div className="flex justify-between gap-2">
              <dt>Specialist ID</dt>
              <dd className="font-mono">{kase.specialistId.slice(0, 8)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Onboarding status</dt>
              <dd>{kase.onboardingStatus}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </>
  );
}
