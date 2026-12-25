// Formatting helpers for the Sales Billing module.
// The server owns every business rule (deadlines, Late, locking, shortfall,
// achievement %). Nothing here recalculates them; it only formats what the API sends.

// The API takes and sends ₹ crore with 2 decimals (so whole lakhs). The UI shows and
// takes plain rupees and converts at the edges: toRupees() / formatRupees() for API
// values, parseRupees() / toApiAmount() for what the user types.
export const UNIT = "₹, without GST";
export const AMOUNT_HELP = "Without GST · in multiples of ₹1,00,000";

/**
 * Every entry holds two amounts, and every figure (estimate, actual, shortfall,
 * achievement %) comes once per metric: API fields `billing_crore` / `booking_crore`
 * on entries and `billing` / `booking` objects on summaries.
 */
export const METRICS = [
  { key: "billing", label: "Billing" },
  { key: "booking", label: "Booking" },
];

/** "Estimated billing" for an estimate, "Actual booking" for a month actual. */
export const amountLabel = (entryType, metric) =>
  `${entryType === "month_actual" ? "Actual" : "Estimated"} ${metric}`;

/** { billing: crore, booking: crore } of an entry. */
export const entryAmounts = (entry) => ({ billing: entry?.billing_crore ?? null, booking: entry?.booking_crore ?? null });

/** The first FY the module covers (FY 2026-27, sent to the API as 2026). */
export const FIRST_FY = 2026;

/**
 * Sales Billing screens in menu order. Each is its own sidebar link and page;
 * `screen` is the key in /me `screens` that says whether the user may open it.
 */
export const BILLING_SCREENS = [
  { id: "my", screen: "my_billing", label: "My billing", description: "Enter your billing and booking estimates and actuals." },
  { id: "data", screen: "all_billing_data", label: "All billing data", description: "Every sales person's billing and booking, month by month." },
  { id: "dashboard", screen: "dashboard", label: "Billing dashboard", description: "Billing and booking estimates, actuals, shortfalls and pending entries." },
  { id: "manage", screen: "manage_entries", label: "Manage entries", description: "Unlock or correct a sales person's entries and see the change history." },
  { id: "roles", screen: "manage_roles", label: "Billing roles", description: "Choose who enters billing, who can view it and who manages it." },
];

/** Path of the first screen the user may open (Dashboard is open to everyone). */
export function firstScreenPath(screens = {}) {
  const first = BILLING_SCREENS.find((s) => screens[s.screen]) ?? BILLING_SCREENS[2];
  return `/sales-billing/${first.id}`;
}

export const ENTRY_TYPES = [
  { value: "quarter_estimate", label: "Quarter estimate" },
  { value: "month_estimate", label: "Month estimate" },
  { value: "month_actual", label: "Month actual" },
];

export const ROLE_LABELS = { sales_person: "Sales person", viewer: "Viewer", admin: "Admin" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const QUARTERS = [
  { value: 1, label: "Q1 (Apr–Jun)", range: "Apr–Jun", months: [4, 5, 6] },
  { value: 2, label: "Q2 (Jul–Sep)", range: "Jul–Sep", months: [7, 8, 9] },
  { value: 3, label: "Q3 (Oct–Dec)", range: "Oct–Dec", months: [10, 11, 12] },
  { value: 4, label: "Q4 (Jan–Mar)", range: "Jan–Mar", months: [1, 2, 3] },
];

// ─── Numbers ────────────────────────────────────────────────────────────────

const isBlank = (v) => v === null || v === undefined || v === "";

const RUPEES_PER_LAKH = 100000;
const groupIn = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inrIn = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** API amount in ₹ crore (2 decimals) -> whole rupees: 0.55 -> 5500000; null -> null. */
export function toRupees(crore) {
  if (isBlank(crore)) return null;
  const n = Number(crore);
  return Number.isFinite(n) ? Math.round(n * 100) * RUPEES_PER_LAKH : null;
}

/** API amount in crore -> "55,00,000" (Indian grouping, for tables with a ₹ header); null -> "—". */
export function formatRupees(crore) {
  const r = toRupees(crore);
  return r === null ? "—" : groupIn.format(r);
}

/** API amount in crore -> "₹55,00,000"; null -> "—". */
export function formatInr(crore) {
  const r = toRupees(crore);
  return r === null ? "—" : inrIn.format(r);
}

/** What the amount box starts with: API crore -> plain rupees, 0.55 -> "5500000"; null -> "". */
export function rupeesInputText(crore) {
  const r = toRupees(crore);
  return r === null ? "" : String(r);
}

/** Typed rupees -> number, allowing commas, spaces and ₹: "55,00,000" -> 5500000; otherwise null. */
export function parseRupees(text) {
  const value = String(text ?? "").replace(/[,\s₹]/g, "");
  return /^\d{1,13}$/.test(value) ? Number(value) : null;
}

/** Typed rupees for display: "5500000" -> "₹55,00,000"; null while it is not a whole number. */
export function formatTypedRupees(text) {
  const r = parseRupees(text);
  return r === null ? null : inrIn.format(r);
}

/** Valid typed rupees -> the API's billing_crore / booking_crore string: "5500000" -> "0.55". */
export function toApiAmount(text) {
  const lakhs = Math.round(parseRupees(text) / RUPEES_PER_LAKH);
  return `${Math.floor(lakhs / 100)}.${String(lakhs % 100).padStart(2, "0")}`;
}

/** Server messages quote amounts as "₹ 0.55 crore"; show them in rupees instead. */
export function rupeeMessage(message) {
  return message ? message.replace(/₹\s?(-?\d+(?:\.\d+)?) crore/g, (_, crore) => formatInr(crore)) : message;
}

/** 86.666 -> "86.67%"; null (estimate 0 or figures incomplete) -> "–". */
export function formatPct(v) {
  if (isBlank(v)) return "–";
  const n = Number(v);
  return Number.isFinite(n) ? `${n.toFixed(2)}%` : "–";
}

/**
 * Returns an error message, or null when the typed rupees can be sent (via toApiAmount).
 * The API keeps 2 decimals of a crore, so only multiples of ₹1,00,000 can be saved.
 */
export function validateAmount(text, metric = "billing") {
  if (String(text ?? "").trim() === "") return `Enter an amount in rupees. Type 0 if there was no ${metric}.`;
  const rupees = parseRupees(text);
  if (rupees === null) return "Type the amount in whole rupees, digits only, e.g. 200000";
  if (rupees % RUPEES_PER_LAKH !== 0) return "Use a multiple of ₹1,00,000, e.g. 200000 or 2500000";
  return null;
}

// ─── Billing + booking pairs ────────────────────────────────────────────────

/** What the two amount boxes start with: { billing: "5500000", booking: "" }. */
export const amountTexts = (entry) => Object.fromEntries(METRICS.map((m) => [m.key, rupeesInputText(entry?.[`${m.key}_crore`])]));

/** { billing: error | null, booking: error | null } for the two typed amounts. */
export const validateAmounts = (texts) => Object.fromEntries(METRICS.map((m) => [m.key, validateAmount(texts[m.key], m.key)]));

export const hasAmountError = (errors) => METRICS.some((m) => errors[m.key]);

/** Typed amounts -> API body fields { billing_crore, booking_crore }. Validate first. */
export const toApiAmounts = (texts) => Object.fromEntries(METRICS.map((m) => [`${m.key}_crore`, toApiAmount(texts[m.key])]));

/** True when both typed amounts equal what the entry already has. */
export const sameAmounts = (texts, entry) => METRICS.every((m) => {
  const saved = toRupees(entry?.[`${m.key}_crore`]);
  return saved !== null && parseRupees(texts[m.key]) === saved;
});

// ─── Dates ──────────────────────────────────────────────────────────────────

/** "2027-03-01" -> "1 Mar 2027". Splits the string so the day never shifts by timezone. */
export function formatDate(ymd) {
  if (!ymd || typeof ymd !== "string") return "—";
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "—";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const IST_FORMAT = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

/** ISO UTC timestamp -> "1 Mar 2027, 10:00 am" in IST. */
export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : IST_FORMAT.format(d);
}

const IST_DATE_FORMAT = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" });

/** ISO UTC timestamp -> "1 Mar 2027" (the IST calendar day). */
export function formatIstDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : IST_DATE_FORMAT.format(d);
}

/** Adds whole days to a "YYYY-MM-DD" string (UTC arithmetic, so no timezone shift). */
export function addDays(ymd, days) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// ─── Financial year labels ──────────────────────────────────────────────────

/** 2026 -> "2026-27" */
export const fyLabel = (fy) => `${fy}-${String(Number(fy) + 1).slice(2)}`;

/** FY dropdown options: FY 2026-27 up to the year after the current FY. */
export function fyOptions(currentFy) {
  const last = Math.max(FIRST_FY, Number(currentFy) || FIRST_FY) + 1;
  const options = [];
  for (let fy = FIRST_FY; fy <= last; fy += 1) options.push({ value: fy, label: `FY ${fyLabel(fy)}` });
  return options;
}

/** Calendar month number of a "YYYY-MM-DD" string. */
export const monthOf = (ymd) => Number(String(ymd).slice(5, 7));

/** FY quarter (1–4) of a calendar month; Q1 = Apr–Jun. */
export const quarterOfMonth = (m) => (m >= 4 ? Math.floor((m - 4) / 3) + 1 : 4);

/** Month options for the dashboard filter, e.g. { value: 1, label: "Jan 2027" }. */
export function monthOptions(fy, quarter) {
  const months = quarter ? QUARTERS[quarter - 1].months : [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];
  return months.map((m) => ({ value: m, label: `${MONTHS[m - 1]} ${m >= 4 ? fy : Number(fy) + 1}` }));
}

const monthLabel = (ymd) => `${MONTHS[monthOf(ymd) - 1]} ${String(ymd).slice(0, 4)}`;

/** "Q4 FY 2026-27" for a quarter estimate, "Jan 2027" for a month entry. */
export function periodLabel(entryType, periodStart) {
  if (entryType !== "quarter_estimate") return monthLabel(periodStart);
  const m = monthOf(periodStart);
  const year = Number(String(periodStart).slice(0, 4));
  return `Q${quarterOfMonth(m)} FY ${fyLabel(m >= 4 ? year : year - 1)}`;
}

/** Same wording the server uses, for cells that only carry entry_type + period_start. */
export function entryLabel(entryType, periodStart) {
  return `${periodLabel(entryType, periodStart)} ${entryType === "month_actual" ? "actual" : "estimate"}`;
}

/**
 * An entry an admin can act on, built from a /entries cell
 * (`estimate_entry`, `actual_entry`; null when no entry is expected).
 * amounts: { billing, booking } in crore.
 */
export function entryTarget(row, entryType, periodStart, amounts, cell) {
  return {
    entry_id: cell?.entry_id ?? null,
    user_id: row.user_id,
    sales_person_name: row.name,
    entry_type: entryType,
    period_start: periodStart,
    entry_label: entryLabel(entryType, periodStart),
    billing_crore: amounts?.billing ?? null,
    booking_crore: amounts?.booking ?? null,
    status: cell?.status ?? null,
    is_late: Boolean(cell?.is_late),
    due_date: cell?.due_date ?? null,
    unlocked_until: cell?.unlocked_until ?? null,
    expected: Boolean(cell),
  };
}

/** { billing, booking } of one field ("estimate" / "actual") of a /entries month or quarter. */
export const figureAmounts = (figures, field) => ({
  billing: figures?.billing?.[field] ?? null,
  booking: figures?.booking?.[field] ?? null,
});

/**
 * Every entry slot of one /entries row in display order: each quarter's estimate,
 * then that quarter's month estimates and actuals. Each item has a `quarter` (1–4).
 */
export function entrySlotsForRow(row) {
  const slots = [];
  (row?.quarters ?? []).forEach((q) => {
    const quarter = Number(String(q.quarter).replace(/\D/g, ""));
    slots.push({ ...entryTarget(row, "quarter_estimate", q.period_start, figureAmounts(q, "estimate"), q.estimate_entry), quarter });
    (row.months ?? []).filter((m) => m.in_module && m.quarter === quarter).forEach((m) => {
      slots.push({ ...entryTarget(row, "month_estimate", m.period_start, figureAmounts(m, "estimate"), m.estimate_entry), quarter });
      slots.push({ ...entryTarget(row, "month_actual", m.period_start, figureAmounts(m, "actual"), m.actual_entry), quarter });
    });
  });
  return slots;
}

// ─── Status ─────────────────────────────────────────────────────────────────

/** Statuses an admin can unlock. */
export const isUnlockable = (status) => status === "Locked" || status === "Late";

/** Lock icon on Locked entries, and on Late ones unless an admin has unlocked them. */
export const showsLock = (entry) => entry?.status === "Locked" || (entry?.status === "Late" && !entry?.unlocked);

/**
 * Fixed position for a popover below the clicked element, or above it near the
 * bottom of the window. Call it from the click handler, not during render.
 */
export function popoverPosition(el, width = 232, height = 190) {
  const r = el.getBoundingClientRect();
  const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
  return r.bottom + height > window.innerHeight
    ? { left, bottom: window.innerHeight - r.top + 4 }
    : { left, top: r.bottom + 4 };
}

/** Server message from an api.js rejection. */
export function errorText(err, fallback = "Something went wrong. Please try again.") {
  return err?.message || fallback;
}
