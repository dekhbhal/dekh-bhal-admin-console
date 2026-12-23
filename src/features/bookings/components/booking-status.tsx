import { Badge } from "@/components/ui/badge";

const VARIANT: Record<string, "secondary" | "outline" | "destructive" | "default"> = {
  SEARCHING: "default",
  ASSIGNED: "outline",
  IN_PROGRESS: "outline",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  EXPIRED: "destructive",
};

export function BookingStatus({ status }: { status: string }) {
  return <Badge variant={VARIANT[status] ?? "outline"}>{status}</Badge>;
}
