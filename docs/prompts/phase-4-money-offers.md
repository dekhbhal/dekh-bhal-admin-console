# Phase 4: Money, offers and discounts

Needs: Frontend phase 3 and this phase's approved API contract.

Read `AGENTS.md`, `docs/admin-spec.md` and `contracts/openapi-admin.json`.

- `/finance`: payments, escrow, payouts, refunds, reconciliation mismatches.
- `/approvals`: refund and payout requests with booking context. No self-approval.
- Money actions are protected against double submit.
- `/offers`: list, create, pause. Fields: code (blank if automatic), percent or flat value,
  maximum discount, minimum order, category or sub-category, audience, validity,
  total and per-user limits. Warn when discount exceeds commission. A redeemed offer's
  value is read-only.
- Dashboard: money and offer cards, only with `metrics:money`.
- CSV export respecting masking and permissions.

**Done when** Playwright covers request and approve, self-approval refusal, offer create
and pause, export and a forbidden role.
