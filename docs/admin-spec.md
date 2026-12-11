# Dekh-Bhal Admin UI design

Dec 11, 2026 · @Mr DArk

## Scope and principles

The admin console is a separate Next.js/TypeScript app for Dekh-Bhal staff and collaborators. It talks only to `/admin/v1` APIs on the existing Spring Boot monolith. Clients and specialists never sign in here.

- **Backend enforces access.** The UI hides what a person can't do, but Spring Security rejects it regardless.
- **Deny by default.** A new staff account sees nothing until a role is assigned.
- **Every change is audited.** Record who, what, before, after, when and why.
- **Sensitive data is masked.** ID numbers, phone numbers and care-recipient medical notes need an explicit permission to reveal.
- **Staff identity is separate.** Invite-only email login with mandatory authenticator-app MFA, not the public phone-number login.

## Roles and permissions

Code checks permissions such as `verification:decide`, never role names. Roles are just bundles of permissions, so you can add a limited collaborator role without a code change.

| Area | Super Admin | Ops Manager | Verifier | Support | Finance | Viewer |
| --- | --- | --- | --- | --- | --- | --- |
| Dashboard metrics | All | All | Verification only | Bookings only | Money only | Counts only |
| Specialist verification | Decide | Decide | Decide | Status only | None | None |
| Suspend or reinstate | Yes | Yes | None | Request | None | None |
| Bookings | Manage | Manage | None | Manage | View | None |
| Users and care recipients | Manage | Manage | None | View, masked | None | None |
| Refunds and payouts | Approve | Request | None | Request refund | Approve | None |
| Catalog, pricing, areas | Edit | Edit | None | View | View | None |
| Staff and roles | Manage | None | None | None | None | None |
| Audit log | View | View | Own actions | Own actions | Own actions | None |

Permission names follow `resource:action`, for example `specialist:suspend`, `booking:assign`, `refund:approve`, `pii:reveal`, `staff:manage`.

Rules that keep collaboration safe:

- Role assignments can carry an expiry date, so contractor access ends on its own.
- Nobody can grant a permission they don't hold, or edit their own roles.
- Refunds, payouts and Super Admin grants need a second person to approve.
- Disabling a staff account revokes its sessions immediately.
- At least one active Super Admin must always exist.

Tables to add: `staff_user`, `role`, `permission`, `role_permission`, `staff_role` (with `expires_at`), `staff_invite`, `approval_request`, `audit_log`.

## Screens and navigation

A left sidebar shows only the sections the signed-in person can open, and each role lands on its own work queue.

| Screen | Route | What's on it | Needs |
| --- | --- | --- | --- |
| Dashboard | `/` | KPI cards, trends, "needs attention" list | `dashboard:view` |
| Verification queue | `/verification` | Pending specialists, oldest first, filters, claim button | `verification:view` |
| Review workspace | `/verification/[id]` | Document viewer beside profile, checklist, approve or reject | `verification:decide` |
| Specialists | `/specialists` | Search, status, categories, expiry dates, suspend | `specialist:view` |
| Users | `/users` | Search, booking history, care recipients (masked) | `user:view` |
| Bookings | `/bookings` | Live requests, offer timeline, manual assign, cancel | `booking:view` |
| Finance | `/finance` | Payments, escrow holds, payouts, refunds | `finance:view` |
| Catalog | `/catalog` | Category tree, sub-categories, prices, slots, required documents | `catalog:view` |
| Approvals | `/approvals` | Refunds, payouts and role grants awaiting a second person | any `*:approve` |
| Staff and roles | `/staff` | Invite, assign roles, expiry, disable | `staff:manage` |
| Audit log | `/audit` | Filter by person, entity, action, date | `audit:view` |

## Specialist verification workflow

There is no "approve specialist" button: verifiers approve or reject each document, and eligibility follows from document status, as your current design does.

Document flow:

1. Submitted: waits in the queue.
2. In review: claimed by one verifier.
3. Approved (expiry date recorded) or rejected (reason code required).
4. A rejected document goes back to Submitted when the specialist re-uploads.
5. The specialist is eligible for jobs once all Tier 1 documents are approved.
6. Tier 2 approval unlocks each specific category.

In the review workspace:

- Claiming locks the case for one verifier, and the lock times out if abandoned.
- Documents open through short-lived signed URLs, and each view is logged.
- Rejections use reason codes (blurred, expired, name mismatch, wrong type) plus an optional note sent to the specialist.
- Suspension is a separate override with a mandatory reason. It blocks job offers without altering document history.

**Safety gap to check:** expiry automation is paused. Confirm that eligibility still ignores documents past their expiry date. If it doesn't, fix that query before launch, and show an "expiring in 30 days" list on the dashboard either way.

## Categories, sub-categories and pricing

Super Admin and Ops Manager can add and edit categories, sub-categories and prices; Support and Finance can only view them. The price sits on the sub-category, which is the service a client books.

| Table | Key fields |
| --- | --- |
| `service_category` | name, description, icon, display order, status |
| `service_subcategory` | category, name, description, duration, status |
| `service_price` | sub-category, amount, currency, unit (hour, visit or shift), commission %, effective from, created by |

The `/catalog` screen shows the category tree on the left. The selected item's details, price form and price history sit on the right.

- A price change adds a new row with an effective date, and never overwrites the old one.
- Each booking stores its own copy of price and commission, so later changes don't affect it.
- Categories and sub-categories are deactivated, never deleted.
- A sub-category needs a current price before it can be activated.
- Names are unique within their parent, and amounts use `BigDecimal` and must be above zero.
- Every change is audited with old and new values.

| API under `/admin/v1` | Permission |
| --- | --- |
| `GET /categories`, `GET /subcategories/{id}/prices` | `catalog:view` |
| `POST /categories`, `PATCH /categories/{id}` | `catalog:manage` |
| `POST /categories/{id}/subcategories`, `PATCH /subcategories/{id}` | `catalog:manage` |
| `POST /subcategories/{id}/prices` | `price:manage` |

## Offers and discounts

Super Admin and Ops Manager create offers on an `/offers` screen; Finance and Support can only view them. Spring Boot calculates every discount, and the client app only sends the code.

| Table | Key fields |
| --- | --- |
| `offer` | code (blank if automatic), percent or flat value, maximum discount, minimum order, category or sub-category, audience, valid from and to, total and per-user limits, status |
| `offer_redemption` | offer, user, booking, discount amount, state (reserved, used, released) |

- One offer applies per booking.
- A use is reserved at booking, confirmed on completion and released on cancellation.
- Limits are checked atomically, so simultaneous bookings can't exceed them.
- Each booking stores list price, discount and amount payable.
- The platform funds discounts: specialist payout is still based on list price.
- The form warns when a discount exceeds commission, because the platform then loses money on that booking.
- Refunds return only what the client paid.
- A redeemed offer's value can't be edited; pause it and create a new one.

Permissions are `offer:view` and `offer:manage`, and the API is `GET`, `POST` and `PATCH` on `/admin/v1/offers`. Track redemptions and total discount cost on the dashboard.

## Dashboard metrics

Show your requested counts first, then the few numbers that tell you when something is breaking. Every card takes a date range, compares with the previous period and links to the filtered list.

| Group | Metric | Definition | Priority |
| --- | --- | --- | --- |
| People | Specialists | By state: registered, pending, eligible, suspended | Requested |
| People | Users | Total, new, and active (booked in last 30 days) | Requested |
| People | Staff | Active accounts by role, pending invites | Requested |
| Bookings | Order requests | By state: requested, assigned, ongoing, completed, cancelled | Requested |
| Money | Gross booking value | Total paid by clients for completed visits | Requested |
| Money | Platform earnings | Commission kept, net of refunds and discounts | Requested |
| Money | Specialist payouts | Paid, pending and failed | Add at launch |
| Money | Escrow held | Money held for visits not yet completed | Add at launch |
| Dispatch | Fill rate | Share of requests that get a specialist | Add at launch |
| Dispatch | Time to assign | Median and 90th percentile, request to acceptance | Add at launch |
| Dispatch | Offers per booking | Specialists tried before one accepts | Add at launch |
| Verification | Backlog and turnaround | Pending cases, oldest age, median hours to decide | Add at launch |
| Verification | Expiring documents | Documents expiring within 30 days | Add at launch |
| Quality | Cancellations and no-shows | Rate, split by client and specialist | Later |
| Quality | Ratings | Average, and count of 1 to 2 star reviews | Later |
| Growth | Supply against demand | Requests per eligible specialist, by area and category | Later |
| Growth | Repeat clients | Share booking again within 30 days | Later |

The "needs attention" list sits above the charts: unassigned bookings close to start time, visits with no Start OTP after the scheduled time, failed payouts, and low-rating reviews.

Time to assign matters because offers go to one specialist at a time with a 5-minute window. Three ignored offers already cost 15 minutes.

## Other admin tasks to handle

Safety incidents and stuck bookings come first, because the people receiving care are often elderly or very young.

| Task | What staff do | When |
| --- | --- | --- |
| Safety incidents | Log a complaint, suspend instantly, track follow-up to closure | Launch |
| Booking rescue | Manually assign, re-dispatch or cancel a stuck booking | Launch |
| OTP exceptions | Close a visit when Start or End OTP fails, with evidence and reason | Launch |
| Refunds and disputes | Review the visit timeline, request and approve refunds | Launch |
| Payout reconciliation | Match gateway records to bookings, retry failed payouts | Launch |
| Catalog and pricing | Manage categories, rates, commission, slots, service areas | Launch |
| Verification rules | Set required documents per category and their validity | Launch |
| Review moderation | Hide abusive reviews, with a recorded reason | Later |
| Support tickets | Link a client or specialist issue to its booking | Later |
| Notifications | Send targeted push messages through FCM | Later |
| Platform settings | Dispatch window, search radius, cancellation fees, test-mode flags | Later |
| Data requests | Export or delete a user's data on request | Later |
| Reports | Download CSV for finance and operations | Later |

## Next.js/TypeScript architecture

Use the App Router with Next.js as a thin server-side layer in front of Spring Boot, so tokens never reach browser JavaScript.

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16.5.x, TypeScript `strict` |
| UI | Tailwind CSS, shadcn/ui, TanStack Table, Recharts |
| Reads | Server Components calling `/admin/v1` |
| Writes | Server Actions, validated with Zod |
| Live screens | TanStack Query polling every 10 to 15 seconds; add SSE later if needed |
| Session | `httpOnly`, `Secure`, `SameSite` cookie; short idle timeout |
| API types | Generated from springdoc OpenAPI with `openapi-typescript` |
| Tests | Vitest, plus Playwright runs for each role |

A [Next.js security release is scheduled for December 15, 2026](https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026), so take that 16.5.x patch when you scaffold.

```text
src/
  app/
    (auth)/login, mfa, accept-invite
    (console)/layout.tsx     sidebar filtered by permission
    (console)/verification, specialists, users, bookings,
              finance, catalog, approvals, staff, audit
  features/<domain>/         components, actions, schemas
  lib/auth/                  session, requirePermission
  lib/api/                   typed server-only client
  proxy.ts                   redirect if no session cookie
```

Check permissions in each page and Server Action, close to the data. Treat `proxy.ts` and hidden buttons as convenience only.

```ts
export type Permission =
  | 'verification:view' | 'verification:decide'
  | 'specialist:suspend' | 'refund:approve' | 'staff:manage';

export async function requirePermission(p: Permission) {
  const session = await getSession(); // server-only
  if (!session) redirect('/login');
  if (!session.permissions.includes(p)) notFound();
  return session;
}
```

On the backend, mirror this with `@PreAuthorize("hasAuthority('verification:decide')")`.

## Backend APIs and build phases

Start with staff access and verification, since no specialist can take a job without them.

| API under `/admin/v1` | Purpose |
| --- | --- |
| `POST /auth/login`, `/auth/mfa`, `GET /me` | Staff session and permission list |
| `/staff`, `/roles`, `/invites` | Access management |
| `GET /verification/cases`, `POST /cases/{id}/claim` | Queue and locking |
| `POST /documents/{id}/decision` | Approve or reject, with reason |
| `POST /specialists/{id}/suspension` | Suspend or reinstate |
| `GET /metrics/summary`, `/metrics/timeseries` | Dashboard, filtered by permission |
| `/bookings`, `POST /bookings/{id}/assign` | Monitoring and rescue |
| `/refunds`, `/payouts`, `/approvals` | Money with second-person approval |
| `GET /audit` | Read-only history |

1. **Access:** staff login, MFA, RBAC, invites, audit log.
2. **Verification:** queue, review workspace, suspend, categories and prices, basic counts.
3. **Operations:** bookings, manual assign, incidents. Depends on the booking and dispatch module.
4. **Money:** payments, payouts, refunds, approvals, offers and discounts, earnings metrics. Depends on the payments module.

Send decisions with the document's version number so two verifiers can't overwrite each other. Compute metrics with indexed queries at first, and add daily summary tables only when they slow down.

This design follows one-specialist-at-a-time dispatch. The project description still mentions an open pool with atomic claiming, so update it to avoid building both.
