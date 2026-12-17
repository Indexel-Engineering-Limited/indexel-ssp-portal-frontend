import { createContext, useContext } from "react";

/**
 * Shared by every Sales Billing screen:
 *  access       — GET /api/sales-billing/me
 *  showToast    — (type: "success" | "error", text) => void
 *  reloadAccess — refetch /me (e.g. after an admin changes their own roles)
 */
export const SalesBillingContext = createContext(null);

export function useSalesBilling() {
  const ctx = useContext(SalesBillingContext);
  if (!ctx) throw new Error("useSalesBilling must be used inside SalesBillingLayout");
  return ctx;
}
