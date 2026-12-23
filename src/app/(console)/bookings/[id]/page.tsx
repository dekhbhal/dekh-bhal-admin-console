import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ApiProblemState } from "@/components/shared/api-problem-state";
import { AutoRefresh } from "@/components/shared/auto-refresh";
import { MaskedField } from "@/components/shared/masked-field";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { revealBookingField } from "@/features/bookings/actions";
import { BookingActions } from "@/features/bookings/components/booking-actions";
import { BookingStatus } from "@/features/bookings/components/booking-status";
import { adminApi } from "@/lib/api/client";
import { loadPage } from "@/lib/api/page-load";
import { hasPermission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";
import { formatDateTime, formatPaise, shortId } from "@/lib/format";

export const metadata: Metadata = { title: "Booking" };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requirePermission("booking:view");
  const can = (permission: Parameters<typeof hasPermission>[1]) => hasPermission(session.permissions, permission);
  const result = await loadPage(adminApi.booking(session.token, id));

  const back = (
    <div className="mb-4">
      <Button variant="ghost" size="xs" asChild>
        <Link href="/bookings">← Back to bookings</Link>
      </Button>
    </div>
  );

  if (result.problem) {
    if (result.problem.status === 404) notFound();
    return (
      <>
        {back}
        <PageHeader title="Booking" />
        <ApiProblemState problem={result.problem} title="Could not load this booking" />
      </>
    );
  }

  const booking = result.data;
  const canReveal = can("pii:reveal");
  const offers = [...booking.offers].sort((a, b) => a.sequenceNo - b.sequenceNo);
  const visit = booking.visitSession;

  return (
    <>
      {back}
      <PageHeader
        title={`Booking ${shortId(booking.bookingId)}`}
        description={`${booking.subServiceCode ?? booking.categoryCode ?? "Service"} · slot ${formatDateTime(booking.slotStartAt)}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <AutoRefresh seconds={12} />
            <BookingStatus status={booking.status} />
          </div>
        }
      />

      <div className="mb-6">
        <BookingActions
          bookingId={booking.bookingId}
          status={booking.status}
          canAssign={can("booking:assign")}
          canManage={can("booking:manage")}
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="booking-details" className="rounded-lg border bg-card p-4">
          <h2 id="booking-details" className="mb-2 text-sm font-semibold">
            Details
          </h2>
          <dl className="divide-y">
            <Row label="Customer">
              {can("user:view") ? (
                <Link href={`/users/${booking.customerId}`} className="font-mono text-xs text-primary hover:underline">
                  {shortId(booking.customerId)}
                </Link>
              ) : (
                <span className="font-mono text-xs">{shortId(booking.customerId)}</span>
              )}
            </Row>
            <Row label="Contact">{booking.contactName ?? "—"}</Row>
            <Row label="Phone">
              {booking.contactPhone ? (
                <MaskedField
                  label="contact phone"
                  value={booking.contactPhone}
                  canReveal={canReveal}
                  onReveal={revealBookingField.bind(null, booking.bookingId, "contactPhone")}
                />
              ) : (
                "—"
              )}
            </Row>
            <Row label="Notes">
              {booking.notes ? (
                <MaskedField
                  label="booking notes"
                  value={booking.notes}
                  canReveal={canReveal}
                  onReveal={revealBookingField.bind(null, booking.bookingId, "notes")}
                />
              ) : (
                "—"
              )}
            </Row>
            <Row label="Address">
              {booking.addressLine ?? "—"} {booking.pincode ? `· ${booking.pincode}` : ""}
            </Row>
            <Row label="Slot">
              {formatDateTime(booking.slotStartAt)} → {formatDateTime(booking.slotEndAt)}
            </Row>
            <Row label="Search deadline">{formatDateTime(booking.searchDeadlineAt)}</Row>
            <Row label="Specialist">
              <span className="font-mono text-xs">{shortId(booking.assignedSpecialistId)}</span>
              {booking.assignedAt ? <span className="text-muted-foreground"> · {formatDateTime(booking.assignedAt)}</span> : null}
            </Row>
            <Row label="Payment">{booking.paymentStatus}</Row>
            <Row label="List price">{formatPaise(booking.listPricePaise, booking.currency)}</Row>
            <Row label="Discount">{formatPaise(booking.discountPaise, booking.currency)}</Row>
            <Row label="Payable">{formatPaise(booking.amountPayablePaise, booking.currency)}</Row>
            {booking.cancelledAt ? (
              <Row label="Cancelled">
                {formatDateTime(booking.cancelledAt)} by {booking.cancelledBy ?? "—"}: {booking.cancelReason ?? "—"}
              </Row>
            ) : null}
          </dl>
        </section>

        <div className="space-y-4">
          <section aria-labelledby="offer-timeline" className="rounded-lg border bg-card p-4">
            <h2 id="offer-timeline" className="mb-3 text-sm font-semibold">
              Offer timeline
            </h2>
            {offers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No offers sent yet.</p>
            ) : (
              <ol className="space-y-3 border-l pl-4">
                {offers.map((offer) => (
                  <li key={offer.offerId} className="text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular text-muted-foreground">#{offer.sequenceNo}</span>
                      <span className="font-mono text-xs">{shortId(offer.specialistId)}</span>
                      <Badge variant={offer.status === "ACCEPTED" ? "secondary" : offer.status === "OFFERED" ? "default" : "outline"}>
                        {offer.status}
                      </Badge>
                      {offer.distanceKm != null ? <span className="text-xs text-muted-foreground">{offer.distanceKm.toFixed(1)} km</span> : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Offered {formatDateTime(offer.offeredAt)} · expires {formatDateTime(offer.expiresAt)}
                      {offer.respondedAt ? ` · responded ${formatDateTime(offer.respondedAt)}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {visit ? (
            <section aria-labelledby="visit-session" className="rounded-lg border bg-card p-4">
              <h2 id="visit-session" className="mb-2 text-sm font-semibold">
                Visit
              </h2>
              <dl className="divide-y">
                <Row label="Status">{visit.status}</Row>
                <Row label="OTP attempts">{visit.otpAttempts}</Row>
                <Row label="Check-in">{formatDateTime(visit.checkinAt)}</Row>
                <Row label="Check-out">{formatDateTime(visit.checkoutAt)}</Row>
                {visit.overrideReason ? (
                  <>
                    <Row label="Override by">
                      <span className="font-mono text-xs">{shortId(visit.overrideByStaffId)}</span>
                    </Row>
                    <Row label="Override reason">{visit.overrideReason}</Row>
                    <Row label="Evidence">{visit.overrideEvidence ?? "—"}</Row>
                  </>
                ) : null}
              </dl>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
