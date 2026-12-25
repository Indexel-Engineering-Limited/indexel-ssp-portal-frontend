// Periods for the Sales Billing module: financial years, quarters, months, due-date
// formatting and entry labels. Re-exported from ./salesBilling, so import from there.

/** The first FY the module covers (FY 2026-27, sent to the API as 2026). */
export const FIRST_FY = 2026;

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const QUARTERS = [
  { value: 1, label: "Q1 (Apr–Jun)", range: "Apr–Jun", months: [4, 5, 6] },
  { value: 2, label: "Q2 (Jul–Sep)", range: "Jul–Sep", months: [7, 8, 9] },
  { value: 3, label: "Q3 (Oct–Dec)", range: "Oct–Dec", months: [10, 11, 12] },
  { value: 4, label: "Q4 (Jan–Mar)", range: "Jan–Mar", months: [1, 2, 3] },
];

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
