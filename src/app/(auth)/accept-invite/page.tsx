import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { InviteForm } from "@/features/auth/components/invite-form";

export const metadata: Metadata = { title: "Accept invite" };

export default async function AcceptInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const value = Array.isArray(token) ? token[0] : token;

  return (
    <Card>
      <CardHeader>
        <h1 className="text-lg font-semibold tracking-tight">Accept your invite</h1>
        <CardDescription>
          Set a password to activate your Dekh-Bhal staff account. You will add an authenticator next.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <InviteForm token={value} />
      </CardContent>
    </Card>
  );
}
