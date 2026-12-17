import ResponsiveFigures from "./ResponsiveFigures";
import ShortfallValue from "./ShortfallValue";
import { UNIT, formatInr, formatPct, formatRupees } from "../../utils/salesBilling";

const MONTH_COLUMNS = [
  { key: "estimate", label: "Estimate", render: (m) => formatRupees(m.estimate) },
  { key: "actual", label: "Actual", render: (m) => formatRupees(m.actual) },
  { key: "shortfall", label: "Month shortfall", render: (m) => <ShortfallValue value={m.shortfall} note={m.shortfall_note} /> },
  { key: "pct", label: "Achievement %", render: (m) => formatPct(m.achievement_pct) },
];

const QUARTER_COLUMNS = [
  { key: "estimate", label: "Quarter estimate", render: (q) => formatRupees(q.estimate) },
  {
    key: "actual",
    label: "Quarter actual",
    render: (q) => (
      <>
        {formatRupees(q.actual)}
        {q.actuals_submitted < 3 && <span className="ml-1 text-[11px] font-normal text-[#6b7280]">({q.actuals_submitted ?? 0}/3 months)</span>}
      </>
    ),
  },
  { key: "shortfall", label: "Quarter shortfall", render: (q) => <ShortfallValue value={q.shortfall} note={q.shortfall_note} /> },
  { key: "pct", label: "Achievement %", render: (q) => formatPct(q.achievement_pct) },
];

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

/** Month rows, quarter rows and FY totals from /my-billing `summary`. */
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

      <Block title="FY totals">
        <div className="flex flex-wrap px-1">
          <Total label="Estimate">{formatInr(totals.estimate)}</Total>
          <Total label="Actual">{formatInr(totals.actual)}</Total>
          <Total label="Month shortfall">{formatInr(totals.month_shortfall)}</Total>
          <Total label="Quarter shortfall">{formatInr(totals.quarter_shortfall)}</Total>
          <Total label="Achievement %">{formatPct(totals.achievement_pct)}</Total>
        </div>
      </Block>

      <Block title="By quarter">
        <ResponsiveFigures
          rows={quarters}
          rowKey={(q) => q.period_start}
          rowLabel={(q) => `${q.quarter} FY ${fyLabel}`}
          firstHeader="Quarter"
          columns={QUARTER_COLUMNS}
          empty="No quarters in this FY are part of Sales Billing."
        />
      </Block>

      <Block title="By month">
        <ResponsiveFigures
          rows={months}
          rowKey={(m) => m.period_start}
          rowLabel={(m) => m.label}
          firstHeader="Month"
          columns={MONTH_COLUMNS}
          empty="No months in this FY are part of Sales Billing."
        />
      </Block>
    </section>
  );
}
