import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Alert, LoadingState, PageHeader } from "../../components/ui/ix";
import Toast from "../../components/salesBilling/Toast";
import useBillingAccess from "../../hooks/useBillingAccess";
import { BILLING_SCREENS, UNIT, errorText } from "../../utils/salesBilling";
import { SalesBillingContext } from "./salesBillingContext";

/**
 * Shell for the Sales Billing screens. Each screen is its own sidebar link, so
 * there is no tab bar here: just the screen's own header, its page and a toast.
 */
export default function SalesBillingLayout() {
  const { pathname } = useLocation();
  const { data: access, error, reload: reloadAccess } = useBillingAccess();

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const showToast = useCallback((type, text) => {
    clearTimeout(toastTimer.current);
    setToast({ type, text });
    toastTimer.current = setTimeout(() => setToast(null), type === "error" ? 6000 : 4000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const context = useMemo(() => (access ? { access, showToast, reloadAccess } : null), [access, showToast, reloadAccess]);

  const screen = BILLING_SCREENS.find((s) => s.id === pathname.split("/")[2]);
  const header = (
    <PageHeader
      title={screen?.label ?? "Sales Billing"}
      subtitle={`${screen?.description ?? "Monthly and quarterly billing estimates and actuals."} Amounts in ${UNIT}.`}
      badge={access?.current_fy_label ? `FY ${access.current_fy_label}` : undefined}
    />
  );

  if (!access) {
    if (error?.status === 403) {
      return (
        <>
          {header}
          <Alert type="warning">You do not have access to Sales Billing. Ask an admin to give you a role.</Alert>
        </>
      );
    }
    return (
      <>
        {header}
        {error ? (
          <Alert type="error">
            {errorText(error, "Could not load Sales Billing.")}{" "}
            <button type="button" onClick={reloadAccess} className="font-semibold underline">Retry</button>
          </Alert>
        ) : (
          <LoadingState text="Loading Sales Billing…" />
        )}
      </>
    );
  }

  return (
    <SalesBillingContext.Provider value={context}>
      {header}
      <Outlet />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </SalesBillingContext.Provider>
  );
}
