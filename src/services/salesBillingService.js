import api from "./api";

// ─── Sales Billing endpoints (/api/sales-billing) ─────────────────────────
// Every response is { success, message, data }. On error api.js rejects with
// Error(message) carrying .status, so callers show err.message as is.

const BASE = "/api/sales-billing";

const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined));

const data = (res) => res.data?.data ?? null;

// Writes also return the server's message, which is written for end users.
const withMessage = (res) => ({ data: res.data?.data ?? null, message: res.data?.message ?? "" });

/** GET /me — roles, visible screens, unit, today (IST) and current FY. */
export async function getBillingAccess() {
  return data(await api.get(`${BASE}/me`));
}

/**
 * GET /my-billing?fy=&user_id= — due_now, upcoming, entries and summary.
 * Without user_id it is the logged-in sales person's own; admins pass user_id to open anyone's.
 * data.mode is "self" (submit with saveMyEntry) or "admin" (enter/correct with a reason).
 */
export async function getMyBilling(fy, userId) {
  return data(await api.get(`${BASE}/my-billing`, { params: clean({ fy, user_id: userId }) }));
}

/** POST /my-entries — { entry_type, period_start, billing_crore, booking_crore } (₹ crore strings from toApiAmount). */
export async function saveMyEntry(payload) {
  return withMessage(await api.post(`${BASE}/my-entries`, payload));
}

/** GET /entries?fy=&user_id= — sales persons × months grid. */
export async function getBillingEntries({ fy, user_id } = {}) {
  return data(await api.get(`${BASE}/entries`, { params: clean({ fy, user_id }) }));
}

/** GET /dashboard?fy=&quarter=&month=&user_id= — every filter optional. */
export async function getBillingDashboard({ fy, quarter, month, user_id } = {}) {
  return data(await api.get(`${BASE}/dashboard`, { params: clean({ fy, quarter, month, user_id }) }));
}

/** GET /sales-persons — for the sales person filter. */
export async function getBillingSalesPersons() {
  const rows = data(await api.get(`${BASE}/sales-persons`));
  return Array.isArray(rows) ? rows : [];
}

// ─── Admin ────────────────────────────────────────────────────────────────

/** POST /admin/entries/:entryId/unlock — { reason, until? } */
export async function unlockBillingEntry(entryId, { reason, until }) {
  return withMessage(await api.post(`${BASE}/admin/entries/${entryId}/unlock`, clean({ reason, until })));
}

/**
 * POST /admin/entries/correct
 * { entry_id, billing_crore, booking_crore, reason } to change an entry, or
 * { user_id, entry_type, period_start, billing_crore, booking_crore, reason } to create a missing one.
 */
export async function correctBillingEntry(payload) {
  return withMessage(await api.post(`${BASE}/admin/entries/correct`, clean(payload)));
}

/** GET /admin/history?entry_id=&user_id=&fy= — newest first. */
export async function getBillingHistory({ entry_id, user_id, fy } = {}) {
  const rows = data(await api.get(`${BASE}/admin/history`, { params: clean({ entry_id, user_id, fy }) }));
  return Array.isArray(rows) ? rows : [];
}

/** GET /admin/roles — every SSP user with their Sales Billing roles. */
export async function getBillingRoles() {
  const rows = data(await api.get(`${BASE}/admin/roles`));
  return Array.isArray(rows) ? rows : [];
}

/** POST /admin/roles — { user_id, role } grants a role or reactivates an inactive one. */
export async function grantBillingRole({ user_id, role }) {
  return withMessage(await api.post(`${BASE}/admin/roles`, { user_id, role }));
}

/** PATCH /admin/roles/:roleId — { is_active } */
export async function setBillingRoleActive(roleId, isActive) {
  return withMessage(await api.patch(`${BASE}/admin/roles/${roleId}`, { is_active: isActive }));
}
