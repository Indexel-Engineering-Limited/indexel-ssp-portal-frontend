import ResponsiveFigures from "./ResponsiveFigures";
import ShortfallValue from "./ShortfallValue";
import { METRICS, UNIT, formatInr, formatPct, formatRupees } from "../../utils/salesBilling";

// The same four columns once for billing and once for booking
const monthColumns = METRICS.flatMap(({ key, label }) => [
  { key: `${key}-estimate`, group: label, label: "Estimate", render: (m) => formatRupees(m[key]?.estimate) },
  { key: `${key}-actual`, group: label, label: "Actual", render: (m) => formatRupees(m[key]?.actual) },
  { key: `${key}-shortfall`, group: label, label: "Month shortfall", render: (m) => <ShortfallValue value={m[key]?.shortfall} note={m[key]?.shortfall_note} /> },
  { key: `${key}-pct`, group: label, label: "Achievement %", render: (m) => formatPct(m[key]?.achievement_pct) },
]);

const quarterColumns = METRICS.flatMap(({ key, label }) => [
  { key: `${key}-estimate`, group: label, label: "Quarter estimate", render: (q) => formatRupees(q[key]?.estimate) },
  {
    key: `${key}-actual`,
    group: label,
    label: "Quarter actual",
    render: (q) => (
      <>
        {formatRupees(q[key]?.actual)}
        {q[key]?.actuals_submitted < 3 && <span className="ml-1 text-[11px] font-normal text-[#6b7280]">({q[key]?.actuals_submitted ?? 0}/3 months)</span>}
      </>
    ),
  },
  { key: `${key}-shortfall`, group: label, label: "Quarter shortfall", render: (q) => <ShortfallValue value={q[key]?.shortfall} note={q[key]?.shortfall_note} /> },
  { key: `${key}-pct`, group: label, label: "Achievement %", render: (q) => formatPct(q[key]?.achievement_pct) },
]);

function Total({ label, children }) {
  return (
    <div className="w-1/2 min-w-0 p-3 sm:w-1/3 lg:w-1/5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">{label}</p>
      <p className="mt-1 text-[18px] font-bold tabular-nums text-[#111827] [overflow-wrap:anywhere]">{children}</p>
    </div>
  );
}

function Block({ title, children }) {
  return (
    <div className="border-t border-[#E5E7EB]">
      <p className="m-0 bg-[#F7F8FA] px-4 py-2 text-[12px] font-semibold text-[#374151]">{title}</p>
      {children}
    </div>
  );
}

/** Month rows, quarter rows and FY totals from /my-billing `summary`, each for billing and booking. */
export default function BillingSummary({ summary, fyLabel }) {
  const months = summary?.months ?? [];
  const quarters = summary?.quarters ?? [];
  const totals = summary?.totals ?? {};

  return (
    <section className="ix-card overflow-hidden">
      <div className="px-4 py-3 sm:px-5">
        <h2 className="m-0 text-[15px] font-semibold text-[#111827]">Summary · FY {fyLabel}</h2>
        <p className="m-0 text-[12px] text-[#6b7280]">All amounts in {UNIT}</p>
      </div>

      {METRICS.map(({ key, label }) => {
        const t = totals[key] ?? {};
        return (
          <Block key={key} title={`FY totals · ${label}`}>
            <div className="flex flex-wrap px-1">
              <Total label="Estimate">{formatInr(t.estimate)}</Total>
              <Total label="Actual">{formatInr(t.actual)}</Total>
              <Total label="Month shortfall">{formatInr(t.month_shortfall)}</Total>
              <Total label="Quarter shortfall">{formatInr(t.quarter_shortfall)}</Total>
              <Total label="Achievement %">{formatPct(t.achievement_pct)}</Total>
            </div>
          </Block>
        );
      })}

      <Block title="By quarter">
        <ResponsiveFigures
          rows={quarters}
          rowKey={(q) => q.period_start}
          rowLabel={(q) => `${q.quarter} FY ${fyLabel}`}
          firstHeader="Quarter"
          columns={quarterColumns}
          empty="No quarters in this FY are part of Sales Billing."
        />
      </Block>

      <Block title="By month">
        <ResponsiveFigures
          rows={months}
          rowKey={(m) => m.period_start}
          rowLabel={(m) => m.label}
          firstHeader="Month"
          columns={monthColumns}
          empty="No months in this FY are part of Sales Billing."
        />
      </Block>
    </section>
  );
}
