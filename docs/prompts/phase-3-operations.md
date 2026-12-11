# Phase 3: Booking operations and safety

Needs: Frontend phase 2 and this phase's approved API contract.

Read `AGENTS.md`, `docs/admin-spec.md` and `contracts/openapi-admin.json`.

- `/bookings`: live list, polling every 10 to 15 seconds.
- Booking detail: offer timeline, manual assign, re-dispatch, cancel, OTP exception
  (evidence and reason required).
- Incident list and detail. Take routes and permissions from the contract.
- `/users`: search, history, masked care recipient details with reveal.
- Dashboard: "needs attention" list above charts; bookings by state, fill rate, time to
  assign (median, 90th percentile), offers per booking, with date range and comparison.

**Done when** Playwright covers each booking action, a rejected assignment (409),
reveal of a masked field and a forbidden role.
