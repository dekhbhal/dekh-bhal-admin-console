import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="text-xl font-semibold tracking-tight">Page not found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        The page you asked for does not exist. Sign in and open it from the sidebar.
      </p>
      <Button asChild variant="outline" size="sm" className="mt-2">
        <Link href="/">Go to dashboard</Link>
      </Button>
    </main>
  );
}
