# Dekh-Bhal Admin Console

Staff-only console for the Dekh-Bhal care-services marketplace. Next.js App Router,
TypeScript strict, Tailwind v4 and shadcn/ui. Read `AGENTS.md` and `docs/admin-spec.md`
before changing anything.

## Status

- **Phases 1–2 are wired to contract v0.2.0.** `contracts/openapi-admin.json` is the canonical
  copy. `src/lib/api/schema.ts` is generated from it with `pnpm api:types`; do not edit either
  by hand.
- Auth follows the contract: password, MFA challenge, then `/me` for effective permissions.
  Accepting an invite returns the authenticator enrollment material and recovery codes once.
  The session token lives only in an `httpOnly` cookie and the server-only API client.
- `/staff`, `/approvals` and `/audit` read contract-shaped pages with server-side paging.
  Staff disable/role changes, invites, invite revoke and approval decisions are wired.
- Phase 2: `/verification` queue and `/verification/[id]` review workspace (claim, per-document
  approve/reject with reason codes and versions, signed file viewer), `/specialists` suspend and
  reinstate, `/catalog` tree with append-only prices and document requirements, and dashboard
  counts from `GET /metrics/summary`.
- **No backend has been exercised.** Everything is tested against a local, contract-shaped
  mock. Do not claim production API verification.
- Contract gaps accepted by the UI: no specialist directory endpoint (`/specialists` is derived
  from the verification queue, so fully verified specialists are not listed); the queue/case
  endpoints require `verification:view`, which Support lacks, so Support cannot reach the
  suspension-request flow; staff disable has no re-enable endpoint; no staff search params.

## Mock sign-in (development only)

With no API configured, the app uses the local mock (`ADMIN_MOCK_API` unset or `1`). It is
disabled in production builds. Seed accounts use the fake password `preview-pass-123` and
authenticator code `123456`:

| Email | Role |
| --- | --- |
| `sa@dekhbhal.test` | Super Admin |
| `ops@dekhbhal.test` | Ops Manager |
| `ver@dekhbhal.test` | Verifier |
| `sup@dekhbhal.test` | Support |
| `fin@dekhbhal.test` | Finance |
| `view@dekhbhal.test` | Viewer |

`new@dekhbhal.test` starts without MFA so the enrolment flow can be reviewed. The pending
invite token is `preview-invite-token`. All fixtures are synthetic.

## Real API

Copy `.env.example` to `.env.local` and set `ADMIN_API_BASE_URL` to the API root including
`/admin/v1`. Set `ADMIN_MOCK_API=0` to require the real API. The browser never receives the
base URL or the session token; only the Next.js server calls the API.

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm api:types    # regenerate src/lib/api/schema.ts from the contract
pnpm typecheck
pnpm lint
pnpm test         # Vitest: contract drift, schemas, problem mapping, mock flows
pnpm e2e          # Playwright: auth, RBAC, reads, writes, MFA enrolment, mobile
pnpm build
```

The Playwright config runs the app on port 3100 and reuses a running server.

## Layout

```
contracts/               canonical admin OpenAPI contract
src/app/(auth)/          login, mfa, mfa/setup, accept-invite
src/app/(console)/       permission-gated shell and screens
src/components/shared/   data table, confirm dialog, masked field, states
src/components/shell/    sidebar, topbar, brand
src/features/<domain>/   actions, schemas, table components
src/lib/api/             generated schema, server-only client, problem mapping, mock
src/lib/auth/            permissions, /me-backed session, requirePermission
src/proxy.ts             cookie-presence redirect only (not authorization)
```
