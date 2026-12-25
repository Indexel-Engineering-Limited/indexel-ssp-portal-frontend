# Build the Sales Billing module (frontend)

You are working in `ieepl-client-frontend`, the SSP frontend (React 19, Vite, Tailwind 4, react-router-dom 7, axios, lucide-react, Material Symbols icons). The backend for this module is finished and tested; do not change it. Build the Sales Billing screens against the API described below.

## What the module does

Each sales person enters three kinds of billing figures, in **₹ crore, without GST, 2 decimals** (50 lakh = 0.50):

| Entry | `entry_type` | `period_start` | Due by |
|---|---|---|---|
| Quarter estimate | `quarter_estimate` | 1st day of the quarter | 1st day of the quarter |
| Month estimate | `month_estimate` | 1st day of the month | 1st day of the month |
| Month actual | `month_actual` | 1st day of the month | 1st day of the next month |

The financial year (FY) runs April to March; Q1 = Apr–Jun, Q2 = Jul–Sep, Q3 = Oct–Dec, Q4 = Jan–Mar. FY 2026-27 is sent to the API as `fy=2026`. The module starts on 1 January 2027 (Q4 FY 2026-27); nothing earlier is ever asked for.

Roles: a **sales person** enters and sees only their own data. A **viewer** sees everyone and the full dashboard and cannot change anything. An **admin** sees everyone, can open any sales person's My billing, can enter, unlock or correct entries with a reason, and manages roles. SSP users with role `ADMIN` are automatically admin of this module. An admin who also sells gets the `sales_person` role as well and submits their own entries like any other sales person.

**The server owns every rule.** Deadlines (11:59 PM IST), Late marking, locking, shortfalls and achievement % are all calculated by the API. Use the `status`, `can_submit`, `overdue`, `unlocked`, `shortfall`, `shortfall_note` and `achievement_pct` fields as given; never recompute them in the browser. The server also checks the role on every request, so hiding a button is for usability only.

## Read these first and follow their patterns

- `src/services/api.js`: shared axios instance. It adds the token, redirects on 401, and rejects with `Error(message)` carrying `.status`.
- `src/services/serviceCallService.js`: how a service module wraps the API.
- `src/pages/ServiceCallsPage.jsx`: page structure, `Toast`, filter input styling, loading/empty states.
- `src/components/ui/ix/index.jsx`: reuse `Btn`, `PageHeader`, `Card`, `KPICard`, `Badge`, `Input`, `Select`, `Textarea`, `Modal`, `Tabs`, `Alert`, `EmptyState`, `LoadingState`, `SectionHeader`.
- `src/App.jsx` (`RequirePermission`), `src/components/layout/Sidebar.jsx` (`ROUTE_MAP`, `iconFor`), `src/services/authService.js` (`hasPermission`, `isAdmin`).

`src/App.jsx` and `src/services/authService.js` already have uncommitted changes. Edit on top of them and do not revert anything.

## Wiring

1. **Sidebar:** add `sales_billing: { to: "/sales-billing", end: false }` to `ROUTE_MAP`, and in `iconFor` return `ReceiptIndianRupee` (from lucide-react) when the name contains `"billing"`. The permission row already exists (`module_key: sales_billing`, section "sales billing"). Users get it when an admin grants them a role, but they must log in again before the menu item appears.
2. **Routes** in `App.jsx`, inside `<RequirePermission moduleKey="sales_billing" />`:

   ```
   /sales-billing            -> redirect to the first screen the user may open
   /sales-billing/my         -> My billing
   /sales-billing/data       -> All billing data
   /sales-billing/dashboard  -> Dashboard
   /sales-billing/manage     -> Manage entries
   /sales-billing/roles      -> Roles
   ```

3. **Layout:** create `SalesBillingLayout` with a page header, a `Tabs` bar and an `<Outlet />`. On mount it calls `GET /api/sales-billing/me` and shares the result through a small React context. Show only the tabs whose `screens.*` flag is true, and redirect away from a screen the user may not open. If `/me` returns 403, show an `Alert`: "You do not have access to Sales Billing. Ask an admin to give you a role."

## Files to create

```
src/services/salesBillingService.js
src/utils/salesBilling.js                    formatting helpers (below)
src/pages/SalesBilling/SalesBillingLayout.jsx
src/pages/SalesBilling/MyBillingPage.jsx
src/pages/SalesBilling/AllBillingDataPage.jsx
src/pages/SalesBilling/SalesBillingDashboardPage.jsx
src/pages/SalesBilling/ManageEntriesPage.jsx
src/pages/SalesBilling/ManageRolesPage.jsx
src/components/salesBilling/EntryStatusBadge.jsx
src/components/salesBilling/AmountInput.jsx
src/components/salesBilling/EntryCard.jsx      one entry with amount input and Submit (mobile-friendly)
src/components/salesBilling/BillingFilters.jsx FY / quarter / month / sales person
src/components/salesBilling/MonthlyBarChart.jsx
src/components/salesBilling/UnlockEntryModal.jsx
src/components/salesBilling/CorrectEntryModal.jsx
src/components/salesBilling/HistoryTable.jsx
```

Split further if a file grows past roughly 300 lines. Do not add npm dependencies: draw the chart with plain SVG.

## Formatting rules (`src/utils/salesBilling.js`)

- **Amounts:** `formatCrore(v)` returns `v.toFixed(2)` (e.g. `0.50`), and `"—"` for `null`. Show the unit "₹ crore, without GST" in every table header or section that shows amounts, and next to every amount input.
- **Percentages:** `formatPct(v)` returns `86.67%`, and `"–"` for `null`. `null` means the estimate was 0 or the figures are incomplete.
- **Shortfall:** when `shortfall` is `null` and `shortfall_note` is set, show the note ("Actual pending", "Actuals pending" or "Estimate missing") in muted text where the number would go.
- **Labels:** always say **"Month shortfall"** or **"Quarter shortfall"**, never just "Shortfall". They intentionally differ: in the example quarter the month shortfalls add up to 3.00 while the quarter shortfall is 2.00.
- **Dates:** `period_start`, `due_date` and `opens_on` are `"YYYY-MM-DD"` strings. Format them by splitting the string (e.g. `1 Mar 2027`); do not pass them to `new Date()`, which shifts the day by timezone. Timestamps (`submitted_at`, `updated_at`, `unlocked_until`, `changed_at`) are ISO UTC; format them with `Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })`.
- **FY dropdown:** from 2026 ("FY 2026-27") to `current_fy + 1`; default `current_fy` from `/me`.

## Entry status badge

| `status` | Look | Extra |
|---|---|---|
| `Not open` | gray | "Opens {opens_on}" |
| `Pending` | yellow | if `overdue`: red text "Overdue – will be marked Late" |
| `Submitted` | blue | if `unlocked`: "Unlocked until {unlocked_until}" |
| `Late` | orange | lock icon unless `unlocked` |
| `Locked` | gray | lock icon |

## API (`/api/sales-billing`, all requests need the login token)

**Billing and booking.** Every entry holds two amounts: `billing_crore` and `booking_crore` (estimated billing and estimated booking for a quarter or month estimate, actual billing and actual booking for a month actual). Both are required when saving; 0 must be typed. Every figure in a summary, grid row, card, chart point or quarter row comes twice, under `billing` and under `booking`, with the same fields inside. Shortfall and achievement % are worked out separately for each. `booking_crore` can be `null` on entries saved before booking was added; show "—".

Every response looks like `{ success, message, data }`. On error, `api.js` rejects with the server's `message`; show it in a toast or alert. The server's messages are written for end users, e.g. "The Mar 2027 actual can be entered from 2027-04-01, after the month has ended" or "This entry is locked. Ask a Sales Billing Admin to unlock it".

### `GET /me`
```json
{ "user_id": 4, "roles": ["sales_person"], "is_admin": false, "is_ssp_admin": false, "is_viewer": false, "is_sales_person": true,
  "screens": { "my_billing": true, "all_billing_data": false, "dashboard": true, "manage_entries": false, "manage_roles": false },
  "unit": "₹ crore, without GST", "metrics": ["billing", "booking"], "module_start": "2027-01-01", "today_ist": "2027-03-01",
  "current_fy": 2026, "current_fy_label": "2026-27" }
```

`screens.my_billing` is true for sales persons and for admins. `is_ssp_admin` is true for SSP `ADMIN` users; only they can grant or change the module `admin` role.

### `GET /my-billing?fy=2026&user_id=` (sales person, admin)
- A sales person always gets their own billing; sending another `user_id` returns 403.
- An admin passes `user_id` to open any sales person's billing. An admin who is also a sales person gets their own when `user_id` is left out. An admin who is not a sales person and sends no `user_id` gets 400 ("Choose a sales person").

`data` contains `fy`, `fy_label`, `unit`, `user_id`, `name`, `is_active`, `mode`, `due_now[]`, `upcoming[]`, `entries[]` and `summary`.
- `mode: "self"`: the logged-in sales person's own billing. Submit with `POST /my-entries`, which only works while `can_submit` is true.
- `mode: "admin"`: an admin viewing a sales person. Enter or correct any slot whose `status` is not `Not open` with `POST /admin/entries/correct`: use the `entry_id` form when `entry_id` is set and the `user_id` form when it is `null`. A reason is always required. Ignore `can_submit` in this mode, because it describes what the sales person can do.
- `due_now`: entries due today or overdue. These can still be submitted; overdue ones will be marked Late.
- `upcoming`: entries already open for early submission but not due yet.
- `entries`: every entry slot of the chosen FY, in order (quarter estimate, then each month's estimate and actual).

Each item in these three lists:
```json
{ "entry_id": 4, "entry_type": "month_estimate", "period_start": "2027-02-01", "period_label": "Feb 2027",
  "entry_label": "Feb 2027 estimate", "opens_on": "2027-01-01", "due_date": "2027-02-01",
  "status": "Locked", "can_submit": false, "overdue": false, "unlocked": false,
  "billing_crore": 5, "booking_crore": 4.5, "is_late": false, "submitted_at": "2027-01-01T04:30:00.000Z",
  "updated_at": "2027-01-01T04:30:00.000Z", "unlocked_until": null }
```
(`entry_id`, `billing_crore` and `booking_crore` are `null` when nothing has been submitted.)

`summary`:
```json
{ "months":   [{ "period_start": "2027-01-01", "label": "Jan 2027", "quarter": 4,
                 "billing": { "estimate": 5, "actual": 4, "shortfall": 1, "shortfall_note": null, "achievement_pct": 80 },
                 "booking": { "estimate": 6, "actual": 7, "shortfall": 0, "shortfall_note": null, "achievement_pct": 116.67 } }],
  "quarters": [{ "quarter": "Q4", "period_start": "2027-01-01",
                 "billing": { "estimate": 15, "actual": 10, "actuals_submitted": 2, "shortfall": null, "shortfall_note": "Actuals pending", "achievement_pct": null },
                 "booking": { "estimate": 12, "actual": 9, "actuals_submitted": 2, "shortfall": null, "shortfall_note": "Actuals pending", "achievement_pct": null } }],
  "totals":   { "billing": { "estimate": 15, "actual": 10, "month_shortfall": 1, "quarter_shortfall": null, "achievement_pct": 100 },
                "booking": { "estimate": 12, "actual": 9, "month_shortfall": 0, "quarter_shortfall": null, "achievement_pct": 105.88 } } }
```

### `POST /my-entries` (sales person)
Body: `{ "entry_type": "month_actual", "period_start": "2027-02-01", "billing_crore": "6.00", "booking_crore": "2.50" }`.
Returns the saved entry in the same shape as above (201 the first time, 200 when updating). `message` is e.g. "Feb 2027 actual saved: billing ₹ 6.00 crore, booking ₹ 2.50 crore", or "… submitted after the due date. It is marked Late and is now locked".

### `GET /entries?fy=2026&user_id=` (All billing data; viewer and admin)
```json
{ "fy": 2026, "fy_label": "2026-27", "unit": "₹ crore, without GST",
  "months": [{ "period_start": "2026-04-01", "label": "Apr 2026", "quarter": 1, "in_module": false }],
  "rows": [{ "user_id": 4, "name": "Amit Sharma", "is_active": true,
    "months": [{ "period_start": "2027-01-01", "label": "Jan 2027", "quarter": 4, "in_module": true,
                 "billing": { "estimate": 5, "actual": 4, "shortfall": 1, "shortfall_note": null, "achievement_pct": 80 },
                 "booking": { "estimate": 6, "actual": 7, "shortfall": 0, "shortfall_note": null, "achievement_pct": 116.67 },
                 "estimate_entry": { "entry_id": 2, "status": "Locked", "is_late": false, "due_date": "2027-01-01", "unlocked_until": null },
                 "actual_entry":   { "entry_id": 3, "status": "Locked", "is_late": false, "due_date": "2027-02-01", "unlocked_until": null } }],
    "quarters": [{ "quarter": "Q4", "period_start": "2027-01-01",
                   "billing": { "estimate": 15, "actual": 10, "actuals_submitted": 2, "shortfall": null, "shortfall_note": "Actuals pending", "achievement_pct": null },
                   "booking": { "…": "same fields" },
                   "estimate_entry": { "entry_id": 1, "status": "Locked", "is_late": false, "due_date": "2027-01-01", "unlocked_until": null } }],
    "totals": { "billing": { "estimate": 15, "actual": 10, "month_shortfall": 1, "quarter_shortfall": null, "achievement_pct": 100 },
                "booking": { "…": "same fields" } } }] }
```
Months with `in_module: false` only have `period_start`, `label`, `quarter` and `in_module`. `*_entry` is `null` when no entry is expected. A sales person calling this gets only their own row; asking for another `user_id` returns 403.

### `GET /dashboard?fy=2026&quarter=4&month=2&user_id=`
Every filter is optional. `quarter` is 1–4, and `month` is a calendar month 1–12 that must fall inside `quarter` if both are sent. A sales person always gets only their own numbers.
```json
{ "filters": { "fy": 2026, "fy_label": "2026-27", "quarter": null, "month": null, "user_id": null },
  "unit": "₹ crore, without GST",
  "cards": { "billing": { "estimate": 18.5, "actual": 10, "month_shortfall": 1, "quarter_shortfall": null, "achievement_pct": 100 },
             "booking": { "…": "same fields" } },
  "monthly_chart": [{ "period_start": "2027-01-01", "label": "Jan 2027", "in_module": true,
                      "billing": { "estimate": 8.5, "actual": 4 }, "booking": { "estimate": 6, "actual": 7 } }],
  "sales_persons": [{ "user_id": 4, "name": "Amit Sharma", "is_active": true,
                      "billing": { "estimate": 15, "actual": 10, "month_shortfall": 1, "quarter_shortfall": null, "achievement_pct": 100 },
                      "booking": { "…": "same fields" } }],
  "quarters": [{ "user_id": 4, "name": "Amit Sharma", "quarter": "Q4", "period_start": "2027-01-01",
                 "billing": { "estimate": 15, "actual": 10, "actuals_submitted": 2, "shortfall": null, "shortfall_note": "Actuals pending", "achievement_pct": null },
                 "booking": { "…": "same fields" } }],
  "pending": [{ "user_id": 5, "name": "Neha Verma", "entry_type": "month_actual", "entry_label": "Jan 2027 actual",
                "period_start": "2027-01-01", "due_date": "2027-02-01", "overdue": true }] }
```

### `GET /sales-persons`
`[{ "user_id": 4, "name": "Amit Sharma", "is_active": true }]`. Used for the sales person filter; a sales person gets only themselves.

### Admin only
- `POST /admin/entries/:entryId/unlock` with `{ "reason": "Invoice posted late", "until": "2027-03-06" }`. `until` is optional and defaults to the end of tomorrow (IST); it must not be in the past. Returns the entry with `unlocked: true`. Returns 400 if the entry is not locked yet.
- `POST /admin/entries/correct` with `{ "entry_id": 3, "billing_crore": "3.10", "booking_crore": "2.00", "reason": "…" }` to change an existing entry, or `{ "user_id": 5, "entry_type": "month_actual", "period_start": "2027-01-01", "billing_crore": "3.10", "booking_crore": "2.00", "reason": "…" }` to create a missing one. `reason` and both amounts are required (prefill the current amounts).
- `GET /admin/history?entry_id=&user_id=&fy=` returns, newest first:
  `{ "id": 2, "entry_id": 8, "action": "correct", "changed_by_name": "Vinod", "changed_at": "…", "reason": "…", "user_id": 5, "sales_person_name": "Neha Verma", "entry_label": "Jan 2027 actual", "old_billing_crore": null, "new_billing_crore": 3.1, "old_booking_crore": null, "new_booking_crore": 2 }`. `action` is one of `unlock`, `correct` or `edit_after_unlock`.
- `GET /admin/roles` returns every SSP user:
  `{ "user_id": 4, "name": "Amit Sharma", "user_name": "amit", "email_id": "…", "ssp_role": "USER", "is_default_admin": false, "billing_roles": [{ "id": 3, "role": "sales_person", "is_active": true, "granted_at": "…", "deactivated_at": null }] }`
- `POST /admin/roles` with `{ "user_id": 3, "role": "sales_person" | "viewer" | "admin" }` grants a role, or reactivates an inactive one.
- `PATCH /admin/roles/:roleId` with `{ "is_active": false }` deactivates a role, e.g. when a sales person leaves; their data is kept. Send `true` to reactivate.
- Only an SSP `ADMIN` (`me.is_ssp_admin`) can grant or change the `admin` role. Hide that option for everyone else; the server returns 403 anyway.

## Screens

### My billing (`/sales-billing/my`, sales person and admin; must work well on a phone)
- **Admins:** show a sales person picker (`GET /sales-persons`) above the page and keep the choice in the URL (`?user_id=`). If the admin is also a sales person (`me.is_sales_person`), default to themselves and label that option "Me"; otherwise start with no one selected and show "Choose a sales person to see their billing". Sales persons get no picker.
- **`mode: "admin"`:** show a banner, "Viewing {name}'s billing as Admin. Changes need a reason and are saved in the history." Replace each card's Submit button with "Enter amount" (no `entry_id`) or "Correct" (has `entry_id`). Both open `CorrectEntryModal` with a required reason. Hide the button for `Not open` slots.
- **Mobile first:** at 360 px wide there must be no horizontal scrolling. Use stacked `EntryCard`s with large tap targets, and switch to a wider layout on desktop.
- **"Due now" at the top** (`due_now`): each card shows the entry label, due date, status badge, amount input and a Submit button. If `overdue` is true, ask for confirmation before submitting: "This is past its due date. It will be marked Late and locked after you submit."
- **"Open for early submission"** (`upcoming`): same cards, lower emphasis.
- **"My entries for FY …"** (`entries`, with an FY selector): group by quarter, and show amount, status, due date and submitted time. Entries with `can_submit` true can be edited in place; the others are read-only, with a lock icon on Locked or Late entries.
- **Summary:** month rows (estimate, actual, month shortfall, achievement %), quarter rows (quarter estimate, quarter actual, quarter shortfall), and FY totals.
- **After saving:** show the server's `message` in a toast and reload `/my-billing`.

### AmountInput
- A text input with `inputMode="decimal"`, placeholder `0.00` and helper text "₹ crore, without GST · 50 lakh = 0.50".
- Validate `^\d{1,6}(\.\d{1,2})?$` before sending. Blank is not allowed (blank means not submitted), and `0` is allowed.
- Each entry uses two of these (billing and booking); send them as `billing_crore` and `booking_crore`.

### All billing data (`/sales-billing/data`, viewer and admin)
- **Filters:** FY and an optional sales person.
- **Layout:** sales persons in rows, with a sticky name column. Months in columns, Apr → Mar. Hide months with `in_module: false` (in FY 2026-27 only Jan–Mar show).
- **Columns:** each month has three sub-columns: Est., Actual, Month shortfall. After each quarter's months, add a quarter group with Q est., Q actual, Quarter shortfall. End with FY totals: estimate, actual, month shortfall, achievement %.
- Mark inactive sales persons with an "Inactive" badge. The table scrolls horizontally inside its card, not the page.
- **Read only for viewers.** For admins, clicking an estimate or actual cell opens a small menu with "Unlock" (when the entry's `status` is `Locked` or `Late`), "Correct amount", and "View history".

### Dashboard (`/sales-billing/dashboard`, everyone)
- **Filters:** FY (default current), quarter, and month (only the months of the chosen quarter; clear the month when the quarter changes). Show a sales person filter only to viewers and admins. Keep filters in the URL query string.
- **KPI cards:** Total estimated, Total actual, Month shortfall (total), Quarter shortfall (total), Achievement %.
- **Monthly chart:** estimate and actual bars side by side, Apr → Mar. Use plain SVG, show values on hover with a `<title>`, include a legend, and render months with `in_module: false` as empty slots.
- **Sales person table:** estimate, actual, month shortfall, achievement %. Every column is sortable client-side.
- **Quarter table:** sales person, quarter, quarter estimate, quarter actual, quarter shortfall (or its note).
- **Pending list:** sales person, entry, due date, and an "Overdue" badge when `overdue`. Show the empty state "Nothing pending" when the list is empty.
- A sales person sees the same layout with only their own numbers, and no sales person column or filter.

### Manage entries (`/sales-billing/manage`, admin)
- **Filters:** sales person (required) and FY. Build the entry list from `GET /entries?fy=&user_id=`: the quarter estimate plus each month's estimate and actual, showing amount, status, due date and actions.
- **Actions:** Unlock (when Locked or Late), Correct amount, and History.
- **"Add missing entry":** a modal with entry type, period, amount and reason. It uses the `user_id` form of `/admin/entries/correct`.
- **UnlockEntryModal:** reason (required) and an "Unlock until" date, defaulting to tomorrow.
- **CorrectEntryModal:** shows the current amount, a new amount (`AmountInput`) and a reason (required).
- **History:** a `HistoryTable` below the list from `/admin/history?user_id=&fy=`, plus a per-entry history from `?entry_id=`. Columns: when (IST), entry, action, old → new amount, changed by, reason.

### Roles (`/sales-billing/roles`, admin)
- Show a table of users with their role chips. Active roles are colored; inactive ones are gray with a "Deactivated {date}" label.
- Mark users with `is_default_admin` as "Admin (SSP)". They need no role row.
- **"Grant role":** a user picker (reuse `SearchableSelect`) plus a role select. The admin role is only offered when `me.is_ssp_admin` is true. An admin may grant themselves `sales_person` to enter their own billing.
- **Per-role toggle:** Deactivate / Reactivate, with a confirm dialog. For a sales person, add the note: "Their entries are kept; they will no longer be asked for new entries."
- After a grant, show: "The user must log in again to see Sales Billing in the menu."

## Done when

- [ ] `npm run lint` and `npm run build` pass.
- [ ] A sales person sees only My billing and Dashboard, and only their own numbers. Opening `/sales-billing/data` or `/sales-billing/manage` redirects them away.
- [ ] A viewer sees All billing data and the full Dashboard, with no Submit, Unlock, Correct or Roles controls anywhere.
- [ ] An admin sees the My billing tab, can pick any sales person, and every change made there asks for a reason and appears in History.
- [ ] An admin who also has the sales person role opens My billing on their own entries and submits them like a sales person.
- [ ] Every amount input and amount table shows "₹ crore, without GST".
- [ ] Amounts show 2 decimals, `0` can be submitted, and blank cannot.
- [ ] Month and quarter shortfall are labelled separately on every screen.
- [ ] An overdue submission asks for confirmation, then shows Late.
- [ ] The error message from the server appears when submitting something not open yet, such as next month's actual.
- [ ] My billing works at 360 px width with no horizontal page scroll.
- [ ] An unlock and a correction appear in History with their reasons.
- [ ] No months before January 2027 appear in pending lists or as Pending.
