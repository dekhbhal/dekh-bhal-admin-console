export type ProblemFieldError = { field: string; message: string };

type ProblemInit = {
  status: number;
  code: string;
  title: string;
  detail?: string;
  traceId?: string;
  fieldErrors?: ProblemFieldError[];
};

/** RFC 7807 problem details returned by the admin API. */
export class ApiProblem extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;
  readonly detail?: string;
  readonly traceId?: string;
  readonly fieldErrors?: ProblemFieldError[];

  constructor(init: ProblemInit) {
    super(init.detail ?? init.title);
    this.name = "ApiProblem";
    this.status = init.status;
    this.code = init.code;
    this.title = init.title;
    this.detail = init.detail;
    this.traceId = init.traceId;
    this.fieldErrors = init.fieldErrors;
  }

  static async fromResponse(response: Response) {
    let body: Partial<ProblemInit> = {};
    try {
      body = (await response.json()) as Partial<ProblemInit>;
    } catch {
      // Non-JSON error body; fall back to the HTTP status.
    }
    return new ApiProblem({
      status: body.status ?? response.status,
      code: body.code ?? `HTTP_${response.status}`,
      title: body.title ?? response.statusText ?? "Request failed",
      detail: body.detail,
      traceId: body.traceId,
      fieldErrors: body.fieldErrors,
    });
  }
}

export function isApiProblem(error: unknown, status?: number): error is ApiProblem {
  return error instanceof ApiProblem && (status === undefined || error.status === status);
}
