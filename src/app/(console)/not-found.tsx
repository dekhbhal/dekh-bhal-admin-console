import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ForbiddenState } from "@/components/shared/states";

export default function ConsoleNotFound() {
  return (
    <div className="py-10">
      <ForbiddenState
        titleAs="h1"
        title="This page is not available"
        description="It does not exist, or your role does not include the permission it needs. Ask a Super Admin if you need access."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/">Back to dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
