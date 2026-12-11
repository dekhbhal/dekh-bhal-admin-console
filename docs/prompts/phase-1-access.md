# Phase 1: Staff access, RBAC and audit

Needs: This phase's approved API contract.

Read `AGENTS.md`, `docs/admin-spec.md` and `contracts/openapi-admin.json`.

Build the admin app foundation.

- Typed server-only API client generated from the contract.
- `requirePermission()`; `proxy.ts` only redirects when the session cookie is absent.
- Screens: login, MFA setup and entry (with recovery codes), accept invite,
  console shell with permission-filtered sidebar, `/staff`, `/approvals`, `/audit`.
- Shared parts: data table with server-side paging and filters, confirm dialog with
  required reason, masked field with reveal, empty, loading, error and forbidden states.

**Done when** each role sees only permitted navigation, direct URLs to other screens
fail, and no token or secret appears in client bundles or browser storage.
