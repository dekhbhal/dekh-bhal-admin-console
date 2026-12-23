import { redirect } from "next/navigation";
import { isApiProblem, type ApiProblem } from "./problem";

export type PageLoad<T> = { data: T; problem?: never } | { data?: never; problem: ApiProblem };

/** Turns a server-side API failure into page state. Expired sessions go back to login. */
export async function loadPage<T>(promise: Promise<T>): Promise<PageLoad<T>> {
  try {
    return { data: await promise };
  } catch (error) {
    if (isApiProblem(error)) {
      if (error.status === 401) redirect("/login");
      return { problem: error };
    }
    throw error;
  }
}

export function isForbidden(problem: ApiProblem) {
  return problem.status === 403;
}
