import { Navigate } from "react-router-dom";
import { firstScreenPath } from "../../utils/salesBilling";
import { useSalesBilling } from "./salesBillingContext";

/**
 * /sales-billing -> the first screen the user may open. An admin who does not sell
 * lands on the next screen instead of My billing's empty sales person picker.
 */
export function SalesBillingHome() {
  const { access } = useSalesBilling();
  const screens = access.is_sales_person ? access.screens : { ...access.screens, my_billing: false };
  return <Navigate to={firstScreenPath(screens)} replace />;
}

/**
 * Renders children only when /me says the user may open `screen`; otherwise
 * redirects. This is for usability only: the server checks the role on every request.
 */
export function RequireScreen({ screen, children }) {
  const { access } = useSalesBilling();
  if (!access.screens?.[screen]) return <Navigate to={firstScreenPath(access.screens)} replace />;
  return children;
}
