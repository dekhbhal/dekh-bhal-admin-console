import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-ring">
      <span className="grid size-7 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
        DB
      </span>
      <span className="text-sm font-semibold tracking-tight">Dekh-Bhal</span>
      <Badge variant="secondary">Admin</Badge>
    </Link>
  );
}
