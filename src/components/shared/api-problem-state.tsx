import { ErrorState, ForbiddenState } from "@/components/shared/states";
import type { ApiProblem } from "@/lib/api/problem";

export function ApiProblemState({ problem, title }: { problem: ApiProblem; title: string }) {
  if (problem.status === 403) return <ForbiddenState />;
  if (problem.status === 429) {
    return (
      <ErrorState
        title="Too many requests"
        description="The admin API is rate limiting this screen. Wait a moment, then reload."
      />
    );
  }
  if (problem.status >= 502 && problem.status <= 504) {
    return (
      <ErrorState
        title="Admin API unavailable"
        description={`${problem.detail ?? "The admin API cannot be reached."} Nothing was changed.`}
      />
    );
  }
  return <ErrorState title={title} description={problem.detail ?? problem.title} />;
}
