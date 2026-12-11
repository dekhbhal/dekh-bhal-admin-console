# Phase 2: Verification, catalog and basic counts

Needs: Frontend phase 1 and this phase's approved API contract.

Read `AGENTS.md`, `docs/admin-spec.md` and `contracts/openapi-admin.json`.

- `/verification`: queue, oldest first, with claim button and case age.
- `/verification/[id]`: document viewer beside profile, checklist, approve or reject per
  document. Rejection needs a reason code (blurred, expired, name mismatch, wrong type)
  and an optional note. No "approve specialist" button. Handle lost lock and 409.
- `/specialists`: search, status, categories, expiry dates, suspend and reinstate
  (reason required). Support can only request suspension.
- `/catalog`: category tree left; details, price form and price history right.
  Price: amount above zero, currency, unit (hour, visit, shift), commission %, effective from.
  Deactivate, never delete. Also required documents and validity per category.
- `/`: count cards by permission linking to filtered lists, plus documents expiring in 30 days.
- Slots and service areas: build only once they appear in the contract.

**Done when** Playwright covers approve, reject, stale decision, suspend, add category,
add sub-category, change price and a forbidden role.
