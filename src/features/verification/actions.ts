"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import type { components } from "@/lib/api/schema";
import { requirePermission } from "@/lib/auth/require-permission";

export type MutationResult = { error?: string };

export async function claimCase(specialistId: string): Promise<MutationResult> {
  const session = await requirePermission("verification:decide");
  try {
    await adminApi.claimCase(session.token, specialistId);
    revalidatePath("/verification");
    revalidatePath(`/verification/${specialistId}`);
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The case could not be claimed.") };
  }
}

export type DocumentDecisionInput = {
  decision: "APPROVE" | "REJECT";
  version: number;
  reasonCode?: components["schemas"]["DocumentDecisionRequest"]["reasonCode"];
  note?: string;
};

export async function decideDocument(
  specialistId: string,
  documentId: string,
  input: DocumentDecisionInput,
): Promise<MutationResult> {
  const session = await requirePermission("verification:decide");
  try {
    await adminApi.decideDocument(session.token, documentId, input);
    revalidatePath("/verification");
    revalidatePath(`/verification/${specialistId}`);
    revalidatePath("/specialists");
    revalidatePath("/audit");
    return {};
  } catch (error) {
    return { error: mutationError(error, "The decision could not be recorded.") };
  }
}

export type DocumentFilesResult = { files?: components["schemas"]["CaseFile"][]; error?: string };

export async function viewDocumentFiles(documentId: string): Promise<DocumentFilesResult> {
  const session = await requirePermission("verification:view");
  try {
    return { files: await adminApi.documentFiles(session.token, documentId) };
  } catch (error) {
    return { error: mutationError(error, "The document files could not be loaded.") };
  }
}
