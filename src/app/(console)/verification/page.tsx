import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { QueueTable } from "@/features/verification/components/queue-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Verification" };

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("verification:view");
  const canDecide = hasPermission(session.permissions, "verification:decide");
  const params = await searchParams;
  const pageNumber = Number.parseInt(first(params.page) ?? "0", 10);
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0;
  const tierRaw = first(params.tier);
  const tier = tierRaw === "1" || tierRaw === "2" ? Number(tierRaw) : undefined;
  const mine = first(params.mine) === "1";

  const result = await loadPage(
    adminApi.verificationQueue(session.token, {
      page,
      size: 25,
      tier,
      claimedBy: mine ? session.id : undefined,
    }),
  );

  // The queue carries ids only; fetch each visible case for the display name.
  const names: Record<string, string> = {};
  if (result.data) {
    const cases = await Promise.allSettled(
      result.data.items.map((item) => adminApi.verificationCase(session.token, item.specialistId)),
    );
    cases.forEach((entry, index) => {
      if (entry.status === "fulfilled") {
        names[result.data!.items[index].specialistId] = entry.value.specialistName;
      }
    });
  }

  return (
    <>
      <PageHeader
        title="Verification"
        description="Pending specialists, oldest case first. Claiming locks a case to one verifier until the decision or the lock timeout."
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/verification">
        <div className="space-y-1">
          <label htmlFor="queue-tier" className="text-xs font-medium text-muted-foreground">
            Tier
          </label>
          <select
            id="queue-tier"
            name="tier"
            defaultValue={tier ? String(tier) : ""}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">All tiers</option>
            <option value="1">Tier 1</option>
            <option value="2">Tier 2</option>
          </select>
        </div>
        <label className="flex h-9 items-center gap-2 text-sm">
          <input type="checkbox" name="mine" value="1" defaultChecked={mine} className="size-4 accent-primary" />
          Claimed by me
        </label>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {tier || mine ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/verification">Clear</Link>
          </Button>
        ) : null}
      </form>

      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load the verification queue" />
      ) : (
        <QueueTable
          page={result.data}
          names={names}
          viewerId={session.id}
          canDecide={canDecide}
          query={{ tier: tier ? String(tier) : undefined, mine: mine ? "1" : undefined }}
        />
      )}
    </>
  );
}
