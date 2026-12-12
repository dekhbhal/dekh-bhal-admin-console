import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { LoginForm } from "@/features/auth/components/login-form";
import { mockApiEnabled } from "@/lib/api/config";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <Card>
      <CardHeader>
        <h1 className="text-lg font-semibold tracking-tight">Sign in</h1>
        <CardDescription>
          Use your Dekh-Bhal staff account. Every sign-in is checked with an authenticator app.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LoginForm mock={mockApiEnabled()} next={next} />
      </CardContent>
    </Card>
  );
}
