import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { mockApiEnabled } from "@/lib/api/config";
import { visibleNav } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const roles = [...new Set(session.roles.flatMap((role) => (role.roleName ? [role.roleName] : [])))];

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>
      <Topbar name={session.name} roles={roles.length > 0 ? roles : ["Staff"]} mock={mockApiEnabled()} />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar items={visibleNav(session.permissions)} />
        <main id="content" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
