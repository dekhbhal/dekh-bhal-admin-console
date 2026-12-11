# Dekh-Bhal admin console (UI)

Read this file and `docs/admin-spec.md` before any task. Task prompts are in `docs/prompts/`.
Do only the phase you are asked for. This repo contains no backend code: never write database
access or business rules here.

## Product
Dekh-Bhal is a care-services marketplace (elder care, child care, companionship,
physiotherapy and more). Care recipients can be vulnerable, so verification,
access control and auditability matter more than speed of delivery.

## Stack
Next.js 16.5.x (latest patch), App Router, TypeScript `strict`, Tailwind, shadcn/ui,
TanStack Table and Query, Zod, Recharts, Vitest, Playwright.

## API contract (the only link to the backend repo)
- `contracts/openapi-admin.json` is copied from the backend repo. Never edit it by hand.
- Generate types with `openapi-typescript`.
- If an endpoint or field you need is missing, list it and stop. Do not invent it.
- Until the backend is ready, mock strictly from the contract (MSW, server side included).
  Report what has only been tested against mocks.

## How to work
1. Inspect the repo and contract, post a plan and wait for approval.
2. Finish with type check, build and tests. Report what passed, failed and was skipped.

## Rules
- The browser never calls the backend directly. Use a server-only API client (`ADMIN_API_BASE_URL`).
- Session token lives in an `httpOnly`, `Secure`, `SameSite` cookie.
- Call `requirePermission()` in every page and Server Action. Permissions come from `GET /admin/v1/me`.
- Hidden buttons and `proxy.ts` are convenience only. The backend is the authority.
- Show masked values as received. Reveal only through the audited API.
- Handle loading, empty, error, forbidden (403) and stale data (409) states.
- No secrets or real personal data in code, mocks or tests.

## Roles and permissions
SA = Super Admin, OPS = Ops Manager, VER = Verifier, SUP = Support,
FIN = Finance, VIEW = Viewer. SA holds every permission.

| Permission | OPS | VER | SUP | FIN | VIEW |
| --- | --- | --- | --- | --- | --- |
| dashboard:view | x | x | x | x | x |
| metrics:counts | x | | | | x |
| metrics:verification | x | x | | | |
| metrics:bookings | x | | x | | |
| metrics:money | x | | | x | |
| verification:view | x | x | | | |
| verification:decide | x | x | | | |
| specialist:view | x | x | x | | |
| specialist:suspend | x | | | | |
| specialist:suspend_request | | | x | | |
| user:view | x | | x | | |
| user:manage | x | | | | |
| booking:view | x | | x | x | |
| booking:assign | x | | x | | |
| booking:manage | x | | x | | |
| finance:view | x | | | x | |
| refund:request | x | | x | | |
| refund:approve | | | | x | |
| payout:request | x | | | | |
| payout:approve | | | | x | |
| catalog:view | x | | x | x | |
| catalog:manage | x | | | | |
| price:manage | x | | | | |
| offer:view | x | | x | x | |
| offer:manage | x | | | | |
| staff:manage | | | | | |
| audit:view | x | | | | |
| audit:view_own | | x | x | x | |
| pii:reveal | x | x | | | |

Separation rules: nobody approves their own request, edits their own roles,
or grants a permission they do not hold. At least one active SA must exist.
