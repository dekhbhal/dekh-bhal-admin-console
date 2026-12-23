"use client";

import { RotateCw } from "lucide-react";
import { useEffect } from "react";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";

/** Fallback for segment error boundaries. Server error details are redacted in production, so the copy is generic. */
export function RouteError({ error, retry, className }: { error: unknown; retry: () => void; className?: string }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;

  return (
    <ErrorState
      className={className}
      titleAs="h1"
      title="This page could not load"
      description={`The admin API may be unavailable or slow. Nothing was changed.${digest ? ` Reference: ${digest}` : ""}`}
      action={
        <Button variant="outline" onClick={() => retry()}>
          <RotateCw aria-hidden="true" />
          Try again
        </Button>
      }
    />
  );
}
