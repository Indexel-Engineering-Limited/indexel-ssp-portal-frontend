import { useCallback } from "react";
import { Alert, KPICard, LoadingState, SectionHeader } from "../../components/ui/ix";
import AmountKpiCard from "../../components/salesBilling/AmountKpiCard";
import BillingFilters from "../../components/salesBilling/BillingFilters";
import MonthlyBarChart from "../../components/salesBilling/MonthlyBarChart";
import { PendingList, QuarterTable, SalesPersonTable } from "../../components/salesBilling/DashboardTables";
import useLoader from "../../hooks/useLoader";
import useQueryFilters from "../../hooks/useQueryFilters";
import { getBillingDashboard, getBillingSalesPersons } from "../../services/salesBillingService";
import { FIRST_FY, METRICS, QUARTERS, UNIT, errorText, formatInr, formatPct, monthOptions } from "../../utils/salesBilling";
import { useSalesBilling } from "./salesBillingContext";

function Panel({ title, sub, children }) {
  return (
    <section className="ix-card overflow-hidden">
      <SectionHeader title={<>{title}{sub && <span className="ml-2 text-[12px] font-normal text-[#6b7280]">{sub}</span>}</>} />
      {children}
    </section>
  );
}

export default function SalesBillingDashboardPage() {
  const { access } = useSalesBilling();
  // Viewers and admins see everyone; a sales person sees only their own numbers
  const canViewAll = Boolean(access.screens?.all_billing_data);

  const [filters, setFilters] = useQueryFilters(["fy", "quarter", "month", "user_id"], { fy: access.current_fy });
  const fy = Math.max(FIRST_FY, filters.fy);
  const quarter = [1, 2, 3, 4].includes(filters.quarter) ? filters.quarter : "";
  const monthAllowed = filters.month !== "" && (!quarter || QUARTERS[quarter - 1].months.includes(filters.month));
  const month = monthAllowed && filters.month >= 1 && filters.month <= 12 ? filters.month : "";
  const userId = canViewAll ? filters.user_id : "";

  const persons = useLoader(canViewAll ? getBillingSalesPersons : null);
  const load = useCallback(
    () => getBillingDashboard({ fy, quarter, month, user_id: userId }),
    [fy, quarter, month, userId],
  );
  const { data, error, loading, reload } = useLoader(load);

  const hasFilters = fy !== access.current_fy || quarter !== "" || month !== "" || userId !== "";
  const personName = userId !== "" ? persons.data?.find((p) => p.user_id === userId)?.name : null;
  const scope = [
    `FY ${data?.filters?.fy_label ?? fy}`,
    quarter && `Q${quarter}`,
    month && monthOptions(fy, null).find((m) => m.value === month)?.label,
    canViewAll ? personName ?? "All sales persons" : null,
  ].filter(Boolean).join(" · ");

  const cards = data?.cards ?? {};
  const cardAmounts = (c = {}) => [c.estimate, c.actual, c.month_shortfall, c.quarter_shortfall].map(formatInr);
  // Both rows of cards share one font size, so billing and booking line up
  const allAmounts = METRICS.flatMap((m) => cardAmounts(cards[m.key]));

  return (
    <>
      <BillingFilters
        fy={fy}
        currentFy={access.current_fy}
        onFyChange={(v) => setFilters({ fy: v })}
        quarter={quarter}
        onQuarterChange={(v) => setFilters({ quarter: v, month: "" })}
        month={month}
        onMonthChange={(v) => setFilters({ month: v })}
        salesPersons={persons.data}
        salesPersonsLoading={persons.loading}
        userId={userId}
        onUserChange={canViewAll ? (v) => setFilters({ user_id: v }) : undefined}
        onClear={hasFilters ? () => setFilters({ fy: "", quarter: "", month: "", user_id: "" }) : undefined}
      />

      {!data ? (
        error ? (
          <Alert type="error">
            {errorText(error, "Could not load the dashboard.")}{" "}
            <button type="button" onClick={reload} className="font-semibold underline">Retry</button>
          </Alert>
        ) : <LoadingState text="Loading dashboard…" />
      ) : (
        <div className={`flex min-w-0 flex-col gap-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          <p className="m-0 text-[12.5px] text-[#6b7280]">
            Showing {scope}. Amounts in {UNIT}.
          </p>

          {/* Per metric: 2 × 2 amounts + a wide Achievement card on tablets; one row of 5 from xl, where the cards are wide enough */}
          {METRICS.map(({ key, label }) => {
            const c = cards[key] ?? {};
            const amounts = cardAmounts(c);
            return (
              <section key={key} aria-label={label} className="flex min-w-0 flex-col gap-2">
                <h2 className="m-0 text-[13px] font-semibold uppercase tracking-wide text-[#374151]">{label}</h2>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                  <AmountKpiCard label={`Total estimated ${key}`} value={amounts[0]} fitTo={allAmounts} sub="Without GST" />
                  <AmountKpiCard label={`Total actual ${key}`} value={amounts[1]} fitTo={allAmounts} sub="Without GST" />
                  <AmountKpiCard label="Month shortfall (total)" value={amounts[2]} fitTo={allAmounts} sub="Without GST" />
                  <AmountKpiCard label="Quarter shortfall (total)" value={amounts[3]} fitTo={allAmounts} sub="Without GST" />
                  <div className="min-w-0 md:col-span-2 xl:col-span-1 [&>*]:h-full">
                    <KPICard label="Achievement %" value={formatPct(c.achievement_pct)} sub="Months with both estimate and actual" variant="blue" />
                  </div>
                </div>
              </section>
            );
          })}

          <div className="grid min-w-0 gap-5 xl:grid-cols-2">
            {METRICS.map(({ key }) => (
              <Panel key={key} title={`Monthly ${key}: estimate vs actual`} sub={UNIT}>
                <div className="p-4 sm:p-5">
                  <MonthlyBarChart data={data.monthly_chart ?? []} metric={key} />
                </div>
              </Panel>
            ))}
          </div>

          {canViewAll && (
            <Panel title="By sales person" sub={UNIT}>
              <SalesPersonTable rows={data.sales_persons ?? []} />
            </Panel>
          )}

          <Panel title="Quarters" sub={UNIT}>
            <QuarterTable rows={data.quarters ?? []} fyLabel={data.filters?.fy_label} showName={canViewAll} />
          </Panel>

          <Panel title="Pending entries" sub="Not submitted, due today or overdue">
            <PendingList rows={data.pending ?? []} showName={canViewAll} />
          </Panel>
        </div>
      )}
    </>
  );
}
