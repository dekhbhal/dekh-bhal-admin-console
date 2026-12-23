"use client";

import { RouteError } from "@/components/shared/route-error";

/** Page-level failures render inside the console shell, so navigation stays usable. */
export default function ConsoleError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} />;
}
