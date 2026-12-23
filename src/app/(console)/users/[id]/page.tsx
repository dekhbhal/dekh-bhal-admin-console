import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { MaskedField } from "@/components/shared/masked-field";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BookingStatus } from "@/features/bookings/components/booking-status";
import { revealCareRecipients, revealUserField } from "@/features/users/actions";
import { CareRecipients } from "@/features/users/components/care-recipients";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatDateTime, formatPaise, shortId } from "@/lib/format";

export const metadata: Metadata = { title: "User" };

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission("user:view");
  const canReveal = hasPermission(session.permissions, "pii:reveal");
  const canBookings = hasPermission(session.permissions, "booking:view");
  const result = await loadPage(adminApi.user(session.token, id));

  const back = (
    <div className="mb-4">
      <Button variant="ghost" size="xs" asChild>
        <Link href="/users">← Back to users</Link>
      </Button>
    </div>
  );

  if (result.problem) {
    if (result.problem.status === 404) notFound();
    return (
      <>
        {back}
        <PageHeader title="User" />
        <ApiProblemState problem={result.problem} title="Could not load this user" />
      </>
    );
  }

  const user = result.data;

  return (
    <>
      {back}
      <PageHeader
        title={user.fullName ?? `User ${shortId(user.id)}`}
        description={`Joined ${formatDateTime(user.createdAt)} · ${user.roles.join(", ")}`}
        actions={<Badge variant={user.status === "ACTIVE" ? "secondary" : "outline"}>{user.status}</Badge>}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
        <section aria-labelledby="user-contact" className="space-y-2 rounded-lg border bg-card p-4">
          <h2 id="user-contact" className="text-sm font-semibold">
            Contact
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex items-center gap-3">
              <dt className="w-16 text-muted-foreground">Phone</dt>
              <dd>
                <MaskedField label="phone" value={user.phone ?? "—"} canReveal={canReveal} onReveal={revealUserField.bind(null, user.id, "phone")} />
              </dd>
            </div>
            <div className="flex items-center gap-3">
              <dt className="w-16 text-muted-foreground">Email</dt>
              <dd>
                {user.email ? (
                  <MaskedField label="email" value={user.email} canReveal={canReveal} onReveal={revealUserField.bind(null, user.id, "email")} />
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="care-recipients" className="space-y-3 rounded-lg border bg-card p-4">
          <h2 id="care-recipients" className="text-sm font-semibold">
            Care recipients
          </h2>
          <CareRecipients recipients={user.careRecipients} canReveal={canReveal} onReveal={revealCareRecipients.bind(null, user.id)} />
        </section>
      </div>

      <section aria-labelledby="booking-history" className="mt-6 space-y-2">
        <h2 id="booking-history" className="text-sm font-semibold">
          Booking history
        </h2>
        {user.bookings.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bookings yet.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Slot</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Payable</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {user.bookings.map((item) => (
                  <TableRow key={item.bookingId}>
                    <TableCell>
                      {canBookings ? (
                        <Link href={`/bookings/${item.bookingId}`} className="font-mono text-xs text-primary hover:underline">
                          {shortId(item.bookingId)}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs">{shortId(item.bookingId)}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <BookingStatus status={item.status} />
                    </TableCell>
                    <TableCell>{formatDateTime(item.slotStartAt)}</TableCell>
                    <TableCell>{item.paymentStatus}</TableCell>
                    <TableCell className="tabular">{formatPaise(item.amountPayablePaise)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}
