import type { Metadata } from "next";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { InviteDialog } from "@/features/staff/components/invite-dialog";
import { InvitesTable } from "@/features/staff/components/invites-table";
import { StaffTable } from "@/features/staff/components/staff-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Staff & roles" };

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

  const [staffResult, rolesResult, invitesResult] = await Promise.all([
    loadPage(adminApi.staff(session.token, { page, size: 25 })),
    loadPage(adminApi.roles(session.token)),
    loadPage(adminApi.invites(session.token, { page: 0, size: 50, status: "PENDING" })),
  ]);

  return (
    <>
      <PageHeader
        title="Staff & roles"
        description="Invite staff, assign permission bundles, and disable accounts. Every change is audited."
        actions={rolesResult.data ? <InviteDialog roles={rolesResult.data} /> : null}
      />

      {rolesResult.problem ? (
        <ApiProblemState problem={rolesResult.problem} title="Could not load roles" />
      ) : staffResult.problem ? (
        <ApiProblemState problem={staffResult.problem} title="Could not load staff" />
      ) : (
        <StaffTable page={staffResult.data} roles={rolesResult.data} />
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
