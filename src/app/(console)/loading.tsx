import { Skeleton } from "@/components/ui/skeleton";
import { TableSkeleton } from "@/components/shared/states";

export default function ConsoleLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <TableSkeleton rows={8} />
    </div>
  );
}
