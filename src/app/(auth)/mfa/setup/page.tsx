import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { MfaSetup } from "@/features/auth/components/mfa-setup";
import { mockApiEnabled } from "@/lib/api/config";
import { MFA_COOKIE } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Set up two-factor authentication" };

export default async function MfaSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const store = await cookies();
  if (!store.get(MFA_COOKIE)) redirect("/login");

  const { next } = await searchParams;
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

  return (
    <Card>
      <CardHeader>
        <h1 className="text-lg font-semibold tracking-tight">Set up an authenticator</h1>
        <CardDescription>Required for all staff accounts before the console opens.</CardDescription>
      </CardHeader>
      <CardContent>
        <MfaSetup next={target} mock={mockApiEnabled()} />
      </CardContent>
    </Card>
  );
}
