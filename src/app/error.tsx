"use client";

import Link from "next/link";
import { RouteError } from "@/components/shared/route-error";

/** Catches failures in route-group layouts, e.g. GET /me failing because the admin API is down. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-24">
      <RouteError error={error} retry={retry} />
      <p className="mt-4 text-center text-sm text-muted-foreground">
        <Link href="/login" className="underline">
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
