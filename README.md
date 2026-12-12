# Dekh-Bhal Admin Console

Staff-only console for the Dekh-Bhal care-services marketplace. Next.js App Router,
TypeScript strict, Tailwind v4 and shadcn/ui. Read `AGENTS.md` and `docs/admin-spec.md`
before changing anything.

## Status

- **Phase 1 is wired to the draft contract.** `contracts/openapi-admin.json` is the canonical
  copy. `src/lib/api/schema.ts` is generated from it with `pnpm api:types`; do not edit either
  by hand.
- Auth follows the contract: password, MFA challenge, optional first-time enrolment, recovery
  codes shown once, then `/me` for effective permissions. The session token lives only in an
  `httpOnly` cookie and the server-only API client.
- `/staff`, `/approvals` and `/audit` read contract-shaped pages with server-side paging and
  filters. Staff status/role changes, invites, invite revoke and approval decisions are wired.
- **No backend has been exercised.** Everything is tested against a local, contract-shaped
  mock. Do not claim production API verification.
- Contract gaps still accepted by the UI: no `version`/`If-Match` for the documented 409
  (stale writes show a reload message), no MFA reset endpoint, no invite-preview endpoint,
  and no metrics endpoints (dashboard cards stay `—`).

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
