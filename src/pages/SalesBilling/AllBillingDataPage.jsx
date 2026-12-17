import { useCallback, useState } from "react";
import { Alert, EmptyState, LoadingState } from "../../components/ui/ix";
import BillingFilters from "../../components/salesBilling/BillingFilters";
import BillingGrid, { BillingGridLegend } from "../../components/salesBilling/BillingGrid";
import EntryActionMenu from "../../components/salesBilling/EntryActionMenu";
import EntryActionModals from "../../components/salesBilling/EntryActionModals";
import useLoader from "../../hooks/useLoader";
import useQueryFilters from "../../hooks/useQueryFilters";
import { getBillingEntries, getBillingSalesPersons } from "../../services/salesBillingService";
import { FIRST_FY, UNIT, errorText, popoverPosition } from "../../utils/salesBilling";
import { useSalesBilling } from "./salesBillingContext";

export default function AllBillingDataPage() {
  const { access, showToast } = useSalesBilling();
  const isAdmin = Boolean(access.is_admin);

  const [filters, setFilters] = useQueryFilters(["fy", "user_id"], { fy: access.current_fy });
  const fy = Math.max(FIRST_FY, filters.fy);
  const userId = filters.user_id;

  const persons = useLoader(getBillingSalesPersons);
  const load = useCallback(() => getBillingEntries({ fy, user_id: userId }), [fy, userId]);
  const { data, error, loading, reload } = useLoader(load);

  const [menu, setMenu] = useState(null);
  const [action, setAction] = useState(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  const openCell = useCallback((e, entry) => {
    setMenu({ entry, position: popoverPosition(e.currentTarget) });
  }, []);

  function handleDone(message) {
    setAction(null);
    showToast("success", message);
    reload();
  }

  return (
    <>
      <BillingFilters
        fy={fy}
        currentFy={access.current_fy}
        onFyChange={(v) => setFilters({ fy: v })}
        salesPersons={persons.data}
        salesPersonsLoading={persons.loading}
        userId={userId}
        onUserChange={(v) => setFilters({ user_id: v })}
        onClear={userId !== "" || fy !== access.current_fy ? () => setFilters({ fy: "", user_id: "" }) : undefined}
      />

      {persons.error && <div className="mb-3"><Alert type="warning">Sales person list: {errorText(persons.error)}</Alert></div>}

      <section className="ix-card relative overflow-hidden">
        {loading && data && (
          <div className="absolute inset-x-0 top-0 z-30 h-0.5 overflow-hidden bg-[#dbe5f8]"><div className="h-full w-1/3 animate-pulse bg-[#2d55a0]" /></div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-2 px-4 py-3 sm:px-5">
          <div>
            <h2 className="m-0 text-[15px] font-semibold text-[#111827]">Billing data · FY {data?.fy_label ?? fy}</h2>
            <p className="m-0 text-[12px] text-[#6b7280]">
              All amounts in {UNIT}. Months before January 2027 are not part of Sales Billing and are hidden.
              {isAdmin && " Click an estimate or actual to unlock, correct or see its history."}
            </p>
          </div>
          <BillingGridLegend />
        </div>

        <div className={`border-t border-[#E5E7EB] transition-opacity ${loading && data ? "opacity-60" : ""}`}>
          {!data ? (
            error ? (
              <div className="p-4">
                <Alert type="error">
                  {errorText(error, "Could not load billing data.")}{" "}
                  <button type="button" onClick={reload} className="font-semibold underline">Retry</button>
                </Alert>
              </div>
            ) : <LoadingState text="Loading billing data…" />
          ) : data.rows.length === 0 ? (
            <EmptyState icon="group_off" title="No sales persons" description="Give users the Sales person role on the Roles screen to see their billing here." />
          ) : !data.months.some((m) => m.in_module) ? (
            <EmptyState icon="event_busy" title={`FY ${data.fy_label} is not part of Sales Billing`} description="Sales Billing starts from January 2027." />
          ) : (
            <BillingGrid data={data} onOpenCell={isAdmin ? openCell : undefined} />
          )}
        </div>
      </section>

      {isAdmin && menu && (
        <EntryActionMenu
          menu={menu}
          onClose={closeMenu}
          onUnlock={(entry) => setAction({ type: "unlock", entry })}
          onCorrect={(entry) => setAction({ type: "correct", entry })}
          onHistory={(entry) => setAction({ type: "history", entry })}
        />
      )}
      {isAdmin && (
        <EntryActionModals action={action} todayIst={access.today_ist} onClose={() => setAction(null)} onDone={handleDone} />
      )}
    </>
  );
}
