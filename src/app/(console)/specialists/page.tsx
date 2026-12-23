import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SpecialistsTable, type SpecialistRow } from "@/features/specialists/components/specialists-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Specialists" };

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SpecialistsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("specialist:view");
  const canSuspend = hasPermission(session.permissions, "specialist:suspend");
  const canRequest =
    !canSuspend && hasPermission(session.permissions, "specialist:suspend_request");
  const params = await searchParams;
  const q = first(params.q)?.trim().toLowerCase() || undefined;

  // shortcut: contract v0.2 has no specialist directory endpoint, so the list is
  // derived from the verification queue (single fetch, capped at the 200 page size).
  // Upgrade to a directory endpoint when one lands in the contract.
  const queueResult = await loadPage(
    adminApi.verificationQueue(session.token, { page: 0, size: 200 }),
  );

  let rows: SpecialistRow[] = [];
  if (queueResult.data) {
    const cases = await Promise.allSettled(
      queueResult.data.items.map((item) => adminApi.verificationCase(session.token, item.specialistId)),
    );
    rows = queueResult.data.items.map((item, index) => {
      const entry = cases[index];
      if (entry.status !== "fulfilled") {
        return {
          specialistId: item.specialistId,
          name: item.specialistId.slice(0, 8),
          onboardingStatus: "—",
          pendingCount: item.pendingCount,
          oldestPendingAt: item.oldestPendingAt,
          nextExpiry: null,
        };
      }
      const kase = entry.value;
      const expiries = kase.documents
        .filter((doc) => doc.status === "APPROVED" && doc.expiryDate)
        .map((doc) => doc.expiryDate!)
        .sort();
      return {
        specialistId: item.specialistId,
        name: kase.specialistName,
        onboardingStatus: kase.onboardingStatus,
        pendingCount: item.pendingCount,
        oldestPendingAt: item.oldestPendingAt,
        nextExpiry: expiries[0] ?? null,
      };
    });
    if (q) {
      rows = rows.filter(
        (row) => row.name.toLowerCase().includes(q) || row.specialistId.toLowerCase().includes(q),
      );
    }
  }

  return (
    <>
      <PageHeader
        title="Specialists"
        description={
          canSuspend
            ? "Specialists currently in verification, with document expiry and suspension controls."
            : canRequest
              ? "Specialists currently in verification. You can request a suspension for an Ops Manager to decide."
              : "Specialists currently in verification, with status and document expiry."
        }
      />

      <p className="mb-4 text-xs text-muted-foreground">
        Contract v0.2 has no specialist directory endpoint yet, so this list covers specialists with pending
        verification. Fully verified specialists appear once the directory endpoint lands.
      </p>

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/specialists">
        <div className="space-y-1">
          <label htmlFor="specialist-q" className="text-xs font-medium text-muted-foreground">
            Search
          </label>
          <Input id="specialist-q" name="q" defaultValue={q} placeholder="Name or ID" className="h-9 w-56" />
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {q ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/specialists">Clear</Link>
          </Button>
        ) : null}
      </form>

      {queueResult.problem ? (
        <ApiProblemState problem={queueResult.problem} title="Could not load specialists" />
      ) : (
        <SpecialistsTable rows={rows} canSuspend={canSuspend} canRequest={canRequest} />
      )}
    </>
  );
}
