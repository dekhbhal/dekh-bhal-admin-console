import type { Metadata } from "next";
import Link from "next/link";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UsersTable } from "@/features/users/components/users-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { requirePermission } from "@/lib/auth/require-permission";

export const metadata: Metadata = { title: "Users" };

function first(value?: string | string[]) {
  return (Array.isArray(value) ? value[0] : value) || undefined;
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("user:view");
  const params = await searchParams;
  const q = first(params.q)?.trim();
  const page = Math.max(0, Number(first(params.page)) || 0);
  const result = await loadPage(adminApi.users(session.token, { query: q, page, size: 25 }));

  return (
    <>
      <PageHeader
        title="Users"
        description="Search users, see booking history and care recipients. Personal data stays masked until revealed through the audited API."
      />
      <form className="mb-4 flex flex-wrap items-end gap-2" action="/users">
        <div className="space-y-1">
          <label htmlFor="user-q" className="text-xs font-medium text-muted-foreground">
            Search
          </label>
          <Input id="user-q" name="q" defaultValue={q} placeholder="Name or phone digits" className="h-9 w-64" />
        </div>
        <Button type="submit" variant="outline">
          Search
        </Button>
        {q ? (
          <Button type="button" variant="ghost" asChild>
            <Link href="/users">Clear</Link>
          </Button>
        ) : null}
      </form>
      {result.problem ? (
        <ApiProblemState problem={result.problem} title="Could not load users" />
      ) : (
        <UsersTable
          rows={result.data.items}
          pagination={{ page: result.data.page, pageSize: result.data.size, totalItems: result.data.total, query: { q } }}
        />
      )}
    </>
  );
}
