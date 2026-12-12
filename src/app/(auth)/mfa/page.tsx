import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { MfaForm } from "@/features/auth/components/mfa-form";
import { mockApiEnabled } from "@/lib/api/config";

export const metadata: Metadata = { title: "Two-factor authentication" };

export default async function MfaPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <Card>
      <CardHeader>
        <h1 className="text-lg font-semibold tracking-tight">Check your authenticator</h1>
        <CardDescription>
          Enter the current code for your staff account to finish signing in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <MfaForm mock={mockApiEnabled()} next={next} />
      </CardContent>
    </Card>
  );
}
