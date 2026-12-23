"use client";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { assignBooking, cancelBooking, closeVisit, redispatchBooking } from "../actions";

const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";

export function BookingActions({
  bookingId,
  status,
  canAssign,
  canManage,
}: {
  bookingId: string;
  status: string;
  canAssign: boolean;
  canManage: boolean;
}) {
  const searching = status === "SEARCHING";
  const otpStage = status === "ASSIGNED" ? "START" : status === "IN_PROGRESS" ? "END" : null;

  return (
    <div className="flex flex-wrap gap-2">
      {canAssign && searching ? (
        <ConfirmDialog
          trigger={<Button size="sm">Assign manually</Button>}
          title="Assign a specialist"
          description="Overrides automatic dispatch. The backend rejects specialists who are suspended, ineligible or already booked for this slot."
          confirmLabel="Assign"
          onConfirm={(reason, form) => assignBooking(bookingId, String(form.get("specialistId") ?? ""), reason)}
        >
          <div className="space-y-1.5">
            <Label htmlFor="assign-specialist">Specialist ID</Label>
            <Input id="assign-specialist" name="specialistId" required pattern={UUID} placeholder="UUID from Specialists" className="font-mono" />
          </div>
        </ConfirmDialog>
      ) : null}
      {canAssign && searching ? (
        <ConfirmDialog
          trigger={<Button size="sm" variant="outline">Re-dispatch</Button>}
          title="Re-dispatch this booking?"
          description="Withdraws the live offer, extends the search window and offers the booking to the next candidate."
          confirmLabel="Re-dispatch"
          onConfirm={(reason) => redispatchBooking(bookingId, reason)}
        />
      ) : null}
      {canManage && otpStage ? (
        <ConfirmDialog
          trigger={<Button size="sm" variant="outline">OTP exception</Button>}
          title={otpStage === "START" ? "Start visit without OTP?" : "Close visit without OTP?"}
          description={`Records an audited override for the ${otpStage === "START" ? "Start" : "End"} OTP. Evidence and a reason are both required.`}
          confirmLabel="Record exception"
          onConfirm={(reason, form) => closeVisit(bookingId, otpStage, String(form.get("evidence") ?? "").trim(), reason)}
        >
          <div className="space-y-1.5">
            <Label htmlFor="otp-evidence">Evidence</Label>
            <Textarea
              id="otp-evidence"
              name="evidence"
              required
              minLength={3}
              maxLength={1000}
              placeholder="e.g. Call with client at 10:05 confirmed specialist arrived; OTP SMS not delivered"
            />
          </div>
        </ConfirmDialog>
      ) : null}
      {canManage && (searching || status === "ASSIGNED") ? (
        <ConfirmDialog
          trigger={<Button size="sm" variant="destructive">Cancel booking</Button>}
          title="Cancel this booking?"
          description="Withdraws any live offer and releases any offer reservation. This cannot be undone."
          confirmLabel="Cancel booking"
          destructive
          onConfirm={(reason) => cancelBooking(bookingId, reason)}
        />
      ) : null}
    </div>
  );
}
