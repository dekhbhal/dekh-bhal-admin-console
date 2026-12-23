"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { components } from "@/lib/api/schema";
import { decideDocument, viewDocumentFiles } from "../actions";

type CaseDocument = components["schemas"]["CaseDocument"];
type CaseFile = components["schemas"]["CaseFile"];

const STATUS_VARIANT: Record<CaseDocument["status"], "secondary" | "outline" | "destructive"> = {
  PENDING: "outline",
  APPROVED: "secondary",
  REJECTED: "destructive",
};

const REASON_LABELS: Record<string, string> = {
  BLURRED: "Blurred photo",
  EXPIRED: "Expired document",
  NAME_MISMATCH: "Name mismatch",
  WRONG_TYPE: "Wrong document type",
};

export function DocumentCard({
  document,
  specialistId,
  canDecide,
}: {
  document: CaseDocument;
  specialistId: string;
  canDecide: boolean;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<CaseFile[]>();
  const [filesError, setFilesError] = useState<string>();
  const [filesPending, startFiles] = useTransition();

  const showFiles = () =>
    startFiles(async () => {
      setFilesError(undefined);
      const result = await viewDocumentFiles(document.id);
      if (result.error) {
        setFilesError(result.error);
        return;
      }
      setFiles(result.files);
    });

  return (
    <section aria-labelledby={`doc-${document.id}`} className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id={`doc-${document.id}`} className="font-medium">
            {document.docTypeName}
          </h3>
          <p className="text-xs text-muted-foreground">
            Tier {document.tier} · {document.docTypeCode}
            {document.last4 ? ` · ••••${document.last4}` : ""}
            {document.issuedDate ? ` · Issued ${document.issuedDate}` : ""}
            {document.expiryDate ? ` · Expires ${document.expiryDate}` : ""}
          </p>
        </div>
        <Badge variant={STATUS_VARIANT[document.status]}>{document.status}</Badge>
      </div>

      {document.status === "REJECTED" ? (
        <p role="note" className="mt-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Rejected: {document.rejectionReasonCode ? (REASON_LABELS[document.rejectionReasonCode] ?? document.rejectionReasonCode) : "No reason code"}
          {document.rejectionReason ? ` — ${document.rejectionReason}` : ""}
        </p>
      ) : null}
      {!document.current ? (
        <p className="mt-2 text-xs text-muted-foreground">Superseded version — kept for history.</p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="xs" variant="outline" onClick={showFiles} disabled={filesPending}>
          {filesPending ? "Loading…" : files ? "Refresh files" : "View document"}
        </Button>
        {canDecide ? (
          <>
            <ConfirmDialog
              trigger={
                <Button size="xs" variant="outline">
                  Approve
                </Button>
              }
              title={`Approve ${document.docTypeName}?`}
              description="Approval is recorded with your identity and the document version. There is no whole-specialist approval."
              confirmLabel={`Approve document`}
              requireReason={false}
              onConfirm={async () => {
                const result = await decideDocument(specialistId, document.id, {
                  decision: "APPROVE",
                  version: document.version,
                });
                if (!result.error) router.refresh();
                return result;
              }}
            />
            <RejectDialog document={document} specialistId={specialistId} />
          </>
        ) : null}
      </div>

      {filesError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {filesError}
        </p>
      ) : null}

      {files ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {files.map((file) =>
            file.mimeType.startsWith("image/") ? (
              // Signed URLs are short-lived; a plain img keeps this a thin viewer.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={file.id}
                src={file.viewUrl}
                alt={`${document.docTypeName} — ${file.side}`}
                className="w-full rounded-md border"
              />
            ) : (
              <a
                key={file.id}
                href={file.viewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-primary hover:underline"
              >
                {document.docTypeName} — {file.side} ({file.mimeType})
              </a>
            ),
          )}
        </div>
      ) : null}
    </section>
  );
}

function RejectDialog({
  document,
  specialistId,
}: {
  document: CaseDocument;
  specialistId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reasonCode, setReasonCode] = useState("BLURRED");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    startTransition(async () => {
      const result = await decideDocument(specialistId, document.id, {
        decision: "REJECT",
        version: document.version,
        reasonCode: reasonCode as components["schemas"]["DocumentDecisionRequest"]["reasonCode"],
        note: note.trim() || undefined,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      setNote("");
      router.refresh();
    });
  }

  return (
    <>
      <Button size="xs" variant="ghost" onClick={() => setOpen(true)}>
        Reject
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setError(undefined);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {document.docTypeName}</DialogTitle>
            <DialogDescription>
              The specialist sees the reason code and your note, then re-uploads the document.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={submit}>
            <div className="space-y-1.5">
              <Label htmlFor={`reason-${document.id}`}>Reason code</Label>
              <select
                id={`reason-${document.id}`}
                value={reasonCode}
                onChange={(event) => setReasonCode(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                required
              >
                {Object.entries(REASON_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`note-${document.id}`}>Note to specialist (optional)</Label>
              <Textarea
                id={`note-${document.id}`}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What to fix on re-upload"
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" variant="destructive" disabled={pending}>
                {pending ? "Rejecting…" : "Reject document"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
