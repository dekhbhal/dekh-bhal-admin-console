import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  await requirePermission("user:view");

  return (
    <>
      <PageHeader
        title="Users"
        description="Search users, see booking history and care recipients. Personal data stays masked until revealed through the audited API."
      />
      <EmptyState
        title="User search connects in phase 3"
        description="Search, history and masked care-recipient details arrive with the users API."
      />
    </>
  );
}
