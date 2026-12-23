"use server";

import { revalidatePath } from "next/cache";
import { adminApi } from "@/lib/api/client";
import { mutationError } from "@/lib/api/action-error";
import type { components } from "@/lib/api/schema";
import { requirePermission } from "@/lib/auth/require-permission";

export type MutationResult = { error?: string; message?: string };

function done() {
  revalidatePath("/catalog");
  revalidatePath("/audit");
  return {};
}

export async function createCategory(input: components["schemas"]["CategoryRequest"]): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.createCategory(session.token, input);
    return { ...done(), message: "Category created." };
  } catch (error) {
    return { error: mutationError(error, "The category could not be created.") };
  }
}

export async function updateCategory(
  id: number,
  input: components["schemas"]["CategoryRequest"],
): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.updateCategory(session.token, id, input);
    return { ...done(), message: "Category updated." };
  } catch (error) {
    return { error: mutationError(error, "The category could not be updated.") };
  }
}

export async function setCategoryActive(id: number, active: boolean): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.setCategoryActive(session.token, id, active);
    return done();
  } catch (error) {
    return { error: mutationError(error, "The category could not be updated.") };
  }
}

export async function createSubCategory(
  categoryId: number,
  input: components["schemas"]["SubCategoryRequest"],
): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.createSubCategory(session.token, categoryId, input);
    return { ...done(), message: "Sub-category created." };
  } catch (error) {
    return { error: mutationError(error, "The sub-category could not be created.") };
  }
}

export async function updateSubCategory(
  id: number,
  input: components["schemas"]["SubCategoryRequest"],
): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.updateSubCategory(session.token, id, input);
    return { ...done(), message: "Sub-category updated." };
  } catch (error) {
    return { error: mutationError(error, "The sub-category could not be updated.") };
  }
}

export async function setSubCategoryActive(id: number, active: boolean): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.setSubCategoryActive(session.token, id, active);
    return done();
  } catch (error) {
    return { error: mutationError(error, "The sub-category could not be updated.") };
  }
}

export async function addPrice(
  subCategoryId: number,
  input: components["schemas"]["PriceRequest"],
): Promise<MutationResult> {
  const session = await requirePermission("price:manage");
  try {
    await adminApi.addPrice(session.token, subCategoryId, input);
    return { ...done(), message: "Price added to history." };
  } catch (error) {
    return { error: mutationError(error, "The price could not be added.") };
  }
}

export async function saveRequirements(
  categoryId: number,
  items: components["schemas"]["RequirementItem"][],
): Promise<MutationResult> {
  const session = await requirePermission("catalog:manage");
  try {
    await adminApi.setDocumentRequirements(session.token, categoryId, items);
    return { ...done(), message: "Required documents saved." };
  } catch (error) {
    return { error: mutationError(error, "The requirements could not be saved.") };
  }
}
