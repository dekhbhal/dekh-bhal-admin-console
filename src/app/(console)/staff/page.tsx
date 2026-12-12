import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InviteDialog } from "@/features/staff/components/invite-dialog";
import { InvitesTable } from "@/features/staff/components/invites-table";
import { StaffTable } from "@/features/staff/components/staff-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Staff & roles" };

const STATUSES = ["ACTIVE", "DISABLED", "INVITED"] as const;

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("staff:manage");
  const params = await searchParams;
  const pageNumber = Number.parseInt(first(params.page) ?? "0", 10);
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0;
  const q = first(params.q)?.trim() || undefined;
  const status = STATUSES.find((value) => value === first(params.status));

  const [staffResult, rolesResult, invitesResult] = await Promise.all([
    loadPage(adminApi.staff(session.token, { page, size: 25, q, status })),
    loadPage(adminApi.roles(session.token)),
    loadPage(adminApi.invites(session.token, { page: 0, size: 50, status: "PENDING" })),
  ]);

  return (
    <>
      <PageHeader
        title="Staff & roles"
        description="Invite staff, assign permission bundles with an expiry date, and disable accounts. Role changes are audited."
        actions={rolesResult.data ? <InviteDialog roles={rolesResult.data} /> : null}
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/staff">
        <div className="space-y-1">
          <label htmlFor="staff-q" className="text-xs font-medium text-muted-foreground">
            Search
          </label>
          <Input
            id="staff-q"
            name="q"
            defaultValue={q}
            placeholder="Name or email"
            className="h-9 w-56"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="staff-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <select
            id="staff-status"
            name="status"
            defaultValue={status ?? ""}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {q || status ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/staff">Clear</Link>
          </Button>
        ) : null}
      </form>

      {rolesResult.problem ? (
        <ApiProblemState problem={rolesResult.problem} title="Could not load roles" />
      ) : staffResult.problem ? (
        <ApiProblemState problem={staffResult.problem} title="Could not load staff" />
      ) : (
        <StaffTable page={staffResult.data} query={{ q, status }} roles={rolesResult.data} />
      )}

      <section className="mt-8 space-y-2" aria-labelledby="pending-invites">
        <h2 id="pending-invites" className="text-sm font-semibold">
          Pending invites
        </h2>
        {invitesResult.problem ? (
          <ApiProblemState problem={invitesResult.problem} title="Could not load invites" />
        ) : (
          <InvitesTable page={invitesResult.data} />
        )}
      </section>
    </>
  );
}
