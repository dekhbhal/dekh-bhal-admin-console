import { Inbox, ShieldX, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type StateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
  titleAs?: "h1" | "h2";
};

function StatePanel({
  title,
  description,
  action,
  icon: Icon = Inbox,
  className,
  titleAs: Title = "h2",
}: StateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      <span className="mb-1 grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <Title className="text-sm font-medium">{title}</Title>
      {description ? (
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function EmptyState(props: StateProps) {
  return <StatePanel {...props} />;
}

export function ErrorState({
  title = "Something went wrong",
  description = "The request could not be completed. Try again in a moment.",
  ...props
}: Partial<StateProps>) {
  return <StatePanel icon={TriangleAlert} title={title} description={description} {...props} />;
}

export function ForbiddenState({
  title = "You don't have access to this page",
  description = "Your role does not include the permission this screen needs. Ask a Super Admin if you need it.",
  ...props
}: Partial<StateProps>) {
  return <StatePanel icon={ShieldX} title={title} description={description} {...props} />;
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 rounded-lg border p-4" aria-hidden="true">
      <Skeleton className="h-4 w-40" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-9 w-full" />
      ))}
    </div>
  );
}
