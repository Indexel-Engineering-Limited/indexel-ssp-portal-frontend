import { useCallback, useEffect, useSyncExternalStore } from "react";
import { getToken } from "../services/authService";
import { getBillingAccess } from "../services/salesBillingService";

/*
 * GET /api/sales-billing/me, shared by the sidebar (which links to show) and the
 * Sales Billing pages, so both use one request and change together when an
 * admin changes their own roles. Cached per login token, so a different user
 * logging in never sees the previous user's menu.
 */

let state = { token: null, data: undefined, error: null, loading: false };
const listeners = new Set();

function setState(next) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => state;

/** Fetches /me unless it is already loaded (or loading) for the current login. */
export function loadBillingAccess(force = false) {
  const token = getToken();
  if (!token) return;
  const current = state.token === token;
  if (current && state.loading) return;
  if (current && !force && (state.data || state.error)) return;

  setState({ token, data: current ? state.data : undefined, error: null, loading: true });
  getBillingAccess().then(
    (data) => { if (state.token === token) setState({ token, data, error: null, loading: false }); },
    (error) => { if (state.token === token) setState({ token, data: undefined, error, loading: false }); },
  );
}

/**
 * { data, error, loading, reload } for the logged-in user's Sales Billing access.
 * Pass enabled = false to read without fetching (e.g. user has no Sales Billing menu).
 */
export default function useBillingAccess(enabled = true) {
  const snap = useSyncExternalStore(subscribe, getSnapshot);

  useEffect(() => {
    if (enabled) loadBillingAccess();
  }, [enabled]);

  const reload = useCallback(() => loadBillingAccess(true), []);
  const mine = snap.token !== null && snap.token === getToken();

  return {
    data: mine ? snap.data : undefined,
    error: mine ? snap.error : null,
    loading: enabled && (!mine || snap.loading),
    reload,
  };
}
