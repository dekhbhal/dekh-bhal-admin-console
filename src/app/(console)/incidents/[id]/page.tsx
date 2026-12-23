import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SeverityBadge } from "@/features/incidents/components/incidents-table";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatDateTime, shortId } from "@/lib/format";

export const metadata: Metadata = { title: "Incident" };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function IncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission("incident:view");
  const result = await loadPage(adminApi.incident(session.token, id));
  const back = (
    <div className="mb-4">
      <Button variant="ghost" size="xs" asChild>
        <Link href="/incidents">← Back to incidents</Link>
      </Button>
    </div>
  );

  if (result.problem) {
    if (result.problem.status === 404) notFound();
    return (
      <>
        {back}
        <PageHeader title="Incident" />
        <ApiProblemState problem={result.problem} title="Could not load this incident" />
      </>
    );
  }

  const incident = result.data;
  const link = (href: string, id?: string | null) =>
    id ? (
      <Link href={href} className="font-mono text-xs text-primary hover:underline">
        {shortId(id)}
      </Link>
    ) : (
      "—"
    );

  return (
    <>
      {back}
      <PageHeader
        title={`${incident.category} incident`}
        description={`Logged ${formatDateTime(incident.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <SeverityBadge severity={incident.severity} />
            <Badge variant="outline">{incident.status}</Badge>
          </div>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="incident-details" className="rounded-lg border bg-card p-4">
          <h2 id="incident-details" className="mb-2 text-sm font-semibold">
            Details
          </h2>
          <p className="mb-3 text-sm">{incident.description}</p>
          <dl className="divide-y">
            <Row label="Occurred">{formatDateTime(incident.occurredAt)}</Row>
            <Row label="Booking">
              {hasPermission(session.permissions, "booking:view")
                ? link(`/bookings/${incident.bookingId}`, incident.bookingId)
                : shortId(incident.bookingId)}
            </Row>
            <Row label="Customer">
              {hasPermission(session.permissions, "user:view")
                ? link(`/users/${incident.customerId}`, incident.customerId)
                : shortId(incident.customerId)}
            </Row>
            <Row label="Specialist">
              <span className="font-mono text-xs">{shortId(incident.specialistId)}</span>
            </Row>
            <Row label="Reported by">
              <span className="font-mono text-xs">{shortId(incident.reportedByStaffId)}</span>
            </Row>
            <Row label="Suspended">{formatDateTime(incident.suspendedAt)}</Row>
            <Row label="Closed">{formatDateTime(incident.closedAt)}</Row>
            {incident.resolutionNotes ? <Row label="Resolution">{incident.resolutionNotes}</Row> : null}
          </dl>
        </section>
        <section aria-labelledby="incident-followups" className="rounded-lg border bg-card p-4">
          <h2 id="incident-followups" className="mb-3 text-sm font-semibold">
            Follow-ups
          </h2>
          {incident.followUps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No follow-ups yet.</p>
          ) : (
            <ol className="space-y-3 border-l pl-4">
              {incident.followUps.map((item) => (
                <li key={item.id} className="text-sm">
                  <p>{item.note}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(item.createdAt)} · <span className="font-mono">{shortId(item.authorStaffId)}</span>
                    {item.statusAfter ? ` · ${item.statusAfter}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
