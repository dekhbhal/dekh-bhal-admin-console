import "server-only";
import { notFound, redirect } from "next/navigation";
import { hasAnyPermission, hasPermission, type Permission } from "./permissions";
import { getSession, type Session } from "./session";

export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.permissions, permission)) notFound();
  return session;
}

export async function requireAnyPermission(permissions: Permission[]): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!hasAnyPermission(session.permissions, permissions)) notFound();
  return session;
}
