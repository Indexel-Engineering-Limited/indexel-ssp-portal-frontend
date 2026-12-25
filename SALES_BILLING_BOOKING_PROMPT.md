# Sales Billing: add booking next to billing (frontend change)

The Sales Billing module already exists in this repo (`src/pages/SalesBilling/*`, `src/components/salesBilling/*`, `src/services/salesBillingService.js`, `src/utils/salesBilling.js`). The backend has changed: **every entry now holds two amounts, billing and booking, instead of one amount.** Update every Sales Billing screen to match. Do not change routes, roles, statuses, deadlines or the rupee input rules.

## What changed in the business rules

- **One entry, two amounts.** The three entry types stay the same: quarter estimate, month estimate and month actual. Each one now has a billing amount and a booking amount:
  - Quarter estimate and month estimate: **Estimated billing** and **Estimated booking**.
  - Month actual: **Actual billing** and **Actual booking**.
- **Both amounts are required on every save.** Blank is not allowed and 0 must be typed. One Submit, Update or Correct saves both together.
- **Status belongs to the entry, not to each amount.** Not open, Pending, Submitted, Late and Locked work as before, as do due dates, locking, Late and unlock. Both amounts lock and unlock together.
- **Every figure is worked out separately for billing and for booking.** That covers estimate, actual, month shortfall, quarter shortfall, FY shortfall, achievement % and team totals. The server calculates all of them. Never calculate them in the frontend; only display what the API sends.
- **Old entries.** Entries saved before this change have `booking_crore: null`. Show "—" for them, and an Admin fills them in with Correct.

## API changes (`/api/sales-billing`)

Amounts are still ₹ crore with 2 decimals in the API. The UI still takes and shows whole rupees and converts at the edges with the existing helpers (`toRupees`, `formatInr`, `formatRupees`, `parseRupees`, `toApiAmount`, `rupeesInputText`).

### Entries (in `/my-billing` `due_now`, `upcoming`, `entries`, and in save, correct and unlock responses)
`amount_crore` is gone. It is replaced by:
```json
{ "entry_id": 4, "entry_type": "month_estimate", "period_start": "2027-02-01", "entry_label": "Feb 2027 estimate",
  "status": "Submitted", "can_submit": true, "overdue": false, "unlocked": false, "due_date": "2027-02-01",
  "billing_crore": 5, "booking_crore": 4.5, "is_late": false, "submitted_at": "…", "updated_at": "…", "unlocked_until": null }
```
Both are `null` when nothing has been submitted, and `booking_crore` alone can be `null` on an old entry.

### Saving
- `POST /my-entries`: `{ entry_type, period_start, billing_crore: "6.00", booking_crore: "2.50" }`.
- `POST /admin/entries/correct`: `{ entry_id, billing_crore, booking_crore, reason }`, or `{ user_id, entry_type, period_start, billing_crore, booking_crore, reason }` to create a missing entry.
- If either amount is missing, the server returns 400 with "billing_crore is required. Type 0 if there is no billing" or the same message for booking.
- Success messages name both amounts: "Feb 2027 actual saved: billing ₹ 6.00 crore, booking ₹ 2.50 crore". Show them through the existing `rupeeMessage()`, which already converts every "₹ X crore" in a message.

### Figures: every figure object is now split under `billing` and `booking`
The fields inside each part are the same ones a single figure had before.

`/my-billing` `summary`:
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

`/entries` rows have the same split on `months[]`, `quarters[]` and `totals`. The entry cells stay at the month or quarter level because one cell is one entry holding both amounts:
```json
{ "period_start": "2027-01-01", "label": "Jan 2027", "quarter": 4, "in_module": true,
  "billing": { "estimate": 5, "actual": 4, "shortfall": 1, "shortfall_note": null, "achievement_pct": 80 },
  "booking": { "estimate": 6, "actual": 7, "shortfall": 0, "shortfall_note": null, "achievement_pct": 116.67 },
  "estimate_entry": { "entry_id": 2, "status": "Locked", "is_late": false, "due_date": "2027-01-01", "unlocked_until": null },
  "actual_entry":   { "entry_id": 3, "status": "Locked", "is_late": false, "due_date": "2027-02-01", "unlocked_until": null } }
```
Months with `in_module: false` still have no figures.

`/dashboard`:
```json
{ "cards": { "billing": { "estimate": 18.5, "actual": 10, "month_shortfall": 1, "quarter_shortfall": null, "achievement_pct": 100 },
             "booking": { "…": "same fields" } },
  "monthly_chart": [{ "period_start": "2027-01-01", "label": "Jan 2027", "in_module": true,
                      "billing": { "estimate": 8.5, "actual": 4 }, "booking": { "estimate": 6, "actual": 7 } }],
  "sales_persons": [{ "user_id": 4, "name": "Amit Sharma", "is_active": true,
                      "billing": { "estimate": 15, "actual": 10, "month_shortfall": 1, "quarter_shortfall": null, "achievement_pct": 100 },
                      "booking": { "…": "same fields" } }],
  "quarters": [{ "user_id": 4, "name": "Amit Sharma", "quarter": "Q4", "period_start": "2027-01-01",
                 "billing": { "estimate": 15, "actual": 10, "actuals_submitted": 2, "shortfall": null, "shortfall_note": "Actuals pending", "achievement_pct": null },
                 "booking": { "…": "same fields" } }],
  "pending": "unchanged" }
```

`/admin/history` rows: `old_amount_crore` and `new_amount_crore` are replaced by `old_billing_crore`, `new_billing_crore`, `old_booking_crore` and `new_booking_crore`. Old booking is `null` for changes made before booking existed.

`/me` also returns `"metrics": ["billing", "booking"]`. Nothing else in it changed.

## Changes to make

### `src/utils/salesBilling.js`
- Add `METRICS = [{ key: "billing", label: "Billing" }, { key: "booking", label: "Booking" }]`. Drive every pair of columns, inputs and cards from it rather than writing billing and booking out twice.
- Add `amountLabel(entryType, metric)`. It returns "Estimated billing" or "Estimated booking" for estimates, and "Actual billing" or "Actual booking" for `month_actual`.
- Change `validateAmount(text, metric = "billing")` so its blank message says "Type 0 if there was no billing." or "…no booking.".
- Add pair helpers:
  - `amountTexts(entry)` returns `{ billing, booking }` as input strings, using `rupeesInputText`.
  - `validateAmounts(texts)` returns `{ billing: error|null, booking: error|null }`.
  - `hasAmountError(errors)`.
  - `toApiAmounts(texts)` returns `{ billing_crore, booking_crore }`.
  - `sameAmounts(texts, entry)` is true when both typed values equal the saved ones.
- `entryTarget(row, entryType, periodStart, amounts, cell)`: `amounts` is now `{ billing, booking }`, and the target carries `billing_crore` and `booking_crore` instead of `amount_crore`.
- Add `figureAmounts(figures, field)`, which returns `{ billing: figures.billing[field], booking: figures.booking[field] }`. Use it in `entrySlotsForRow` and the grid to build targets, with field `"estimate"` for estimate cells and `"actual"` for actual cells.
- Update the screen descriptions in `BILLING_SCREENS` to mention billing and booking.

### New `src/components/salesBilling/AmountPairInput.jsx`
- It renders two `AmountInput`s, labelled with `amountLabel(entryType, metric)`.
- Props: `entryType`, `values`, `errors`, `onChange(metric, text)`, `disabled`, `autoFocus` (first box only) and `side`.
- `side` puts the boxes side by side from `sm` up; otherwise they stack.
- Use it in every place that takes amounts.

### `EntryCard.jsx`
- State is `texts = amountTexts(entry)`, with an error for each box plus one server error.
- Submit validates both amounts. `onSubmit(entry, { billing, booking })` receives the typed texts.
- The button is disabled when `sameAmounts` is true. It says "Update" when `entry.entry_id` exists, otherwise "Submit".
- Boxes are stacked in the `card` layout and side by side in the `row` layout. The button sits below them, full width on a phone.
- The read-only view lists both amounts with their labels, the lock icon and "Without GST".
- The Late confirmation lists both amounts.
- Admin mode keeps the read-only view with the "Correct" button, or "Enter amounts" when there is no entry yet.

### `MyBillingPage.jsx`
- Submit sends `saveMyEntry({ entry_type, period_start, ...toApiAmounts(amounts) })`.
- Update the hint texts to mention billing and booking.

### `CorrectEntryModal.jsx` and `AddMissingEntryModal.jsx`
- Use `AmountPairInput`. Both amounts and the reason are required.
- In CorrectEntryModal, prefill the boxes with the entry's current amounts so an admin can change just one.
- Send `...toApiAmounts(amounts)`.
- New titles: "Correct amounts" and "Enter missing amounts".

### `EntrySummaryBox.jsx`
Show both current amounts with `amountLabel` and the "without GST" note.

### `ResponsiveFigures.jsx`
- Columns get an optional `group` ("Billing" or "Booking").
- In the table (md and up), grouped columns get a header row with one spanning cell per group, plus a left border where each group starts.
- On a phone, each card shows a small heading per group above that group's figures.

### `BillingSummary.jsx` (My billing)
- FY totals become two blocks: "FY totals · Billing" and "FY totals · Booking", each with Estimate, Actual, Month shortfall, Quarter shortfall and Achievement %.
- "By quarter" and "By month" use the same four columns once per metric, grouped: Estimate, Actual, Shortfall (via `ShortfallValue` with `shortfall_note`) and Achievement %.

### `BillingGrid.jsx` (All billing data)
- Each sales person gets **two rows**, Billing then Booking, with the same columns as before: Est., Actual and Month shortfall per month, the quarter group, and FY totals.
- The sticky first cell shows the name and Inactive badge on the Billing row, and a small "BILLING" or "BOOKING" tag on both rows.
- Draw a thicker top border between sales persons.
- Clicking an estimate or actual cell on either row opens the same entry, built with `figureAmounts(m, "estimate")` or `figureAmounts(m, "actual")`.

### `DashboardTables.jsx` and `SalesBillingDashboardPage.jsx`
- **Cards:** two rows, headed "Billing" and "Booking". Each row has Total estimated, Total actual, Month shortfall, Quarter shortfall and Achievement %. Pass all eight amounts as `fitTo` so both rows share one font size.
- **Chart:** `MonthlyBarChart` gets a `metric` prop and reads `d[metric].estimate` and `d[metric].actual`, including in the table view and tooltips. Show two panels, "Monthly billing: estimate vs actual" and "Monthly booking: estimate vs actual", side by side from `xl` and stacked below that.
- **Sales person table:** Name, then Estimate, Actual, Month shortfall and Achievement % under a Billing group header, and the same four under a Booking group header. Every column still sorts, with empty values last. Give each column a `get(row)` function for nested values.
- **Quarter table:** Estimate, Actual (with "(2/3)" while incomplete), Quarter shortfall and Achievement % for each metric, grouped.
- **Pending list:** unchanged.

### `HistoryTable.jsx`
- The "Old → new" cell shows two lines, Billing and Booking.
- For an unlock, show the value with "(no change)". When old equals new, show the value with "(same)". Otherwise show "old → **new**".

### `ManageEntryList.jsx` and `EntryActionMenu.jsx`
- Replace the Amount column with Billing and Booking columns. Update `colSpan` on the quarter heading rows.
- Rename the action labels to "Correct amounts" and "Enter amounts" / "Enter missing amounts".

### `salesBillingService.js`
Update the JSDoc for `saveMyEntry` and `correctBillingEntry` to the new body fields. The calls themselves don't change.

## Rules that stay the same
- The UI takes whole rupees, in multiples of ₹1,00,000, without GST. It sends crore strings via `toApiAmount`.
- Use `formatInr` and `formatRupees` for display, with "—" for `null` and `formatPct` returning "–" for `null`.
- Show the server's `shortfall_note` ("Actual pending", "Actuals pending", "Estimate missing") wherever a shortfall is `null`.
- My billing must still work at 360 px without sideways scrolling. Wide admin tables (grid, dashboard tables, history, manage list) may scroll inside their own container.

## Done when
- [ ] No code reads `amount_crore`, `old_amount_crore`, `new_amount_crore` or a flat `estimate`/`actual`/`shortfall` on a figure; everything goes through `billing` or `booking`.
- [ ] A sales person can submit and update an entry with both amounts. Leaving either blank shows the "Type 0 if there was no …" message under that box. Typing 0 works.
- [ ] The Update button is disabled until one of the two amounts changes.
- [ ] Late confirmation, toasts and history show both amounts in rupees.
- [ ] An admin's Correct form opens with the current amounts filled in. Enter amounts on an empty slot creates the entry with both.
- [ ] My billing summary, the All billing data grid (two rows per person), the dashboard cards, both charts, the sales person table (sortable on every column) and the quarter table all show billing and booking separately.
- [ ] An old entry with `booking_crore: null` shows "—" for booking without errors.
- [ ] `npx eslint src/pages/SalesBilling src/components/salesBilling src/services/salesBillingService.js src/utils/salesBilling.js` and `npm run build` pass.
