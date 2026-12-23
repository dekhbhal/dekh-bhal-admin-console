"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { components } from "@/lib/api/schema";
import { saveRequirements } from "../actions";

type Item = components["schemas"]["RequirementItem"];
type Row = { docTypeId: string; mandatory: boolean; validityMonths: string };

export function RequirementsEditor({
  categoryId,
  initial,
  canManage,
}: {
  categoryId: number;
  initial: Item[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(
    initial.map((item) => ({
      docTypeId: String(item.docTypeId),
      mandatory: item.mandatory,
      validityMonths: item.validityMonths == null ? "" : String(item.validityMonths),
    })),
  );
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (!canManage) {
    return (
      <ul className="space-y-1 text-sm">
        {initial.length === 0 ? (
          <li className="text-muted-foreground">No document requirements configured.</li>
        ) : (
          initial.map((item, index) => (
            <li key={index}>
              Document type {item.docTypeId} — {item.mandatory ? "mandatory" : "optional"}
              {item.validityMonths ? `, valid ${item.validityMonths} months` : ""}
            </li>
          ))
        )}
      </ul>
    );
  }

  function update(index: number, patch: Partial<Row>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function save() {
    const items: Item[] = [];
    for (const row of rows) {
      const docTypeId = Number(row.docTypeId);
      const validity = row.validityMonths.trim() === "" ? null : Number(row.validityMonths);
      if (!Number.isInteger(docTypeId) || docTypeId < 1) {
        setError("Each row needs a document type ID.");
        return;
      }
      if (validity !== null && (!Number.isInteger(validity) || validity < 1)) {
        setError("Validity must be at least 1 month, or blank.");
        return;
      }
      items.push({ docTypeId, mandatory: row.mandatory, validityMonths: validity });
    }
    setError(undefined);
    setNotice(undefined);
    startTransition(async () => {
      const result = await saveRequirements(categoryId, items);
      if (result.error) {
        setError(result.error);
        return;
      }
      setNotice(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {rows.map((row, index) => (
          <li key={index} className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-xs text-muted-foreground">
              Document type ID
              <Input
                aria-label={`Document type ID row ${index + 1}`}
                className="h-9 w-36"
                type="number"
                min={1}
                value={row.docTypeId}
                onChange={(e) => update(index, { docTypeId: e.target.value })}
              />
            </label>
            <label className="flex h-9 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={row.mandatory}
                onChange={(e) => update(index, { mandatory: e.target.checked })}
              />
              Mandatory
            </label>
            <label className="space-y-1 text-xs text-muted-foreground">
              Valid (months)
              <Input
                aria-label={`Validity months row ${index + 1}`}
                className="h-9 w-32"
                type="number"
                min={1}
                value={row.validityMonths}
                onChange={(e) => update(index, { validityMonths: e.target.value })}
                placeholder="No expiry"
              />
            </label>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
            >
              Remove
            </Button>
          </li>
        ))}
        {rows.length === 0 ? <li className="text-sm text-muted-foreground">No requirements yet.</li> : null}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRows((current) => [...current, { docTypeId: "", mandatory: true, validityMonths: "" }])}
        >
          Add document type
        </Button>
        <Button type="button" size="sm" onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Save requirements"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
