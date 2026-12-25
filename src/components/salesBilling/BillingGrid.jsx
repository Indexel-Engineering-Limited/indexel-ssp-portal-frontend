import ShortfallValue from "./ShortfallValue";
import { METRICS, UNIT, entryTarget, figureAmounts, formatRupees, formatDate, formatPct } from "../../utils/salesBilling";

// Small marker next to an amount; Locked and Not open carry none.
const MARKERS = {
  Pending: { color: "#F5B83D", label: "Pending" },
  Submitted: { color: "#4085E4", label: "Submitted (sales person can still change it)" },
  Late: { color: "#E8730C", label: "Late" },
};

function Dot({ status }) {
  const m = MARKERS[status];
  if (!m) return null;
  return <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0" style={{ background: m.color, borderRadius: "50%" }} />;
}

const cellTitle = (cell) => (cell ? `${cell.status}${cell.due_date ? ` · due ${formatDate(cell.due_date)}` : ""}` : "No entry expected");

/** An estimate or actual cell; a button opening the admin menu when `onOpen` is passed. */
function AmountCell({ value, cell, target, onOpen, first = false, className = "" }) {
  const content = (
    <span className="inline-flex items-center justify-end gap-1.5">
      <Dot status={cell?.status} />
      <span className="tabular-nums">{formatRupees(value)}</span>
    </span>
  );
  return (
    <td className={`text-right ${first ? "border-l border-[#E5E7EB]" : ""} ${className}`} title={cellTitle(cell)}>
      {onOpen ? (
        <button
          type="button"
          onClick={(e) => onOpen(e, target())}
          className="w-full rounded px-1 py-0.5 text-right hover:bg-[#EDF3FC] hover:text-[#285598] focus-visible:outline-2 focus-visible:outline-[#4085E4]"
        >
          {content}
        </button>
      ) : content}
    </td>
  );
}

const SUB_HEADERS = {
  month: ["Est.", "Actual", "Month shortfall"],
  quarter: ["Q est.", "Q actual", "Quarter shortfall"],
  totals: ["Estimate", "Actual", "Month shortfall", "Achievement %"],
};

/** Groups the in-module months by quarter, in Apr → Mar order. */
function quarterGroups(months) {
  const groups = [];
  months.filter((m) => m.in_module).forEach((m) => {
    const last = groups[groups.length - 1];
    if (last && last.quarter === m.quarter) last.months.push(m);
    else groups.push({ quarter: m.quarter, months: [m] });
  });
  return groups;
}

/**
 * Sales persons in rows (a Billing row and a Booking row each), months (Apr → Mar,
 * in-module only) in columns, a quarter group after each quarter, FY totals at the end.
 * Pass onOpenCell for admins; a cell opens its entry, which holds both amounts.
 */
export default function BillingGrid({ data, onOpenCell }) {
  const groups = quarterGroups(data.months ?? []);
  const shade = "bg-[#F7F9FC]";

  return (
    <div className="overflow-x-auto">
      <table className="min-w-max">
        <thead>
          <tr>
            <th rowSpan={2} className="sticky left-0 z-20 border-r border-[#E5E7EB] bg-[#F7F8FA] text-left align-bottom">
              Sales person
              <span className="block text-[10px] font-medium normal-case tracking-normal">{UNIT}</span>
            </th>
            {groups.map((g) => [
              ...g.months.map((m) => (
                <th key={m.period_start} colSpan={3} className="border-l border-[#E5E7EB] text-center">{m.label}</th>
              )),
              <th key={`q${g.quarter}`} colSpan={3} className={`border-l border-[#E5E7EB] text-center ${shade}`}>Q{g.quarter} FY {data.fy_label}</th>,
            ])}
            <th colSpan={4} className={`border-l border-[#E5E7EB] text-center ${shade}`}>FY {data.fy_label} totals</th>
          </tr>
          <tr>
            {groups.map((g) => [
              ...g.months.flatMap((m) => SUB_HEADERS.month.map((h, i) => (
                <th key={`${m.period_start}-${h}`} className={`text-right ${i === 0 ? "border-l border-[#E5E7EB]" : ""}`}>{h}</th>
              ))),
              ...SUB_HEADERS.quarter.map((h, i) => (
                <th key={`q${g.quarter}-${h}`} className={`text-right ${shade} ${i === 0 ? "border-l border-[#E5E7EB]" : ""}`}>{h}</th>
              )),
            ])}
            {SUB_HEADERS.totals.map((h, i) => (
              <th key={`t-${h}`} className={`text-right ${shade} ${i === 0 ? "border-l border-[#E5E7EB]" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => {
            const months = new Map(row.months.map((m) => [m.period_start, m]));
            const quarters = new Map(row.quarters.map((q) => [q.quarter, q]));
            return METRICS.map(({ key: metric, label }, mi) => (
              <tr key={`${row.user_id}-${metric}`} className={mi === 0 ? "border-t-2 border-t-[#E5E7EB]" : ""}>
                <td className="sticky left-0 z-10 border-r border-[#E5E7EB] bg-white">
                  <span className="flex items-center justify-between gap-3 whitespace-nowrap">
                    {mi === 0 ? (
                      <span className="flex items-center gap-2 font-medium">
                        {row.name}
                        {!row.is_active && <span className="ix-badge ix-badge-gray">Inactive</span>}
                      </span>
                    ) : <span aria-hidden="true" />}
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6b7280]">{label}</span>
                  </span>
                </td>
                {groups.map((g) => {
                  const q = quarters.get(`Q${g.quarter}`);
                  const qf = q?.[metric];
                  return [
                    ...g.months.flatMap((gm) => {
                      const m = months.get(gm.period_start) ?? {};
                      const f = m[metric] ?? {};
                      return [
                        <AmountCell
                          key={`${gm.period_start}-e`} first value={f.estimate} cell={m.estimate_entry} onOpen={onOpenCell}
                          target={() => entryTarget(row, "month_estimate", gm.period_start, figureAmounts(m, "estimate"), m.estimate_entry)}
                        />,
                        <AmountCell
                          key={`${gm.period_start}-a`} value={f.actual} cell={m.actual_entry} onOpen={onOpenCell}
                          target={() => entryTarget(row, "month_actual", gm.period_start, figureAmounts(m, "actual"), m.actual_entry)}
                        />,
                        <td key={`${gm.period_start}-s`} className="text-right"><ShortfallValue value={f.shortfall} note={f.shortfall_note} /></td>,
                      ];
                    }),
                    q ? (
                      <AmountCell
                        key={`q${g.quarter}-e`} first className={shade} value={qf?.estimate} cell={q.estimate_entry} onOpen={onOpenCell}
                        target={() => entryTarget(row, "quarter_estimate", q.period_start, figureAmounts(q, "estimate"), q.estimate_entry)}
                      />
                    ) : <td key={`q${g.quarter}-e`} className={`border-l border-[#E5E7EB] text-right ${shade}`}>—</td>,
                    <td key={`q${g.quarter}-a`} className={`text-right tabular-nums ${shade}`}>{formatRupees(qf?.actual)}</td>,
                    <td key={`q${g.quarter}-s`} className={`text-right ${shade}`}><ShortfallValue value={qf?.shortfall} note={qf?.shortfall_note} /></td>,
                  ];
                })}
                <td className={`border-l border-[#E5E7EB] text-right font-semibold tabular-nums ${shade}`}>{formatRupees(row.totals?.[metric]?.estimate)}</td>
                <td className={`text-right font-semibold tabular-nums ${shade}`}>{formatRupees(row.totals?.[metric]?.actual)}</td>
                <td className={`text-right font-semibold tabular-nums ${shade}`}>{formatRupees(row.totals?.[metric]?.month_shortfall)}</td>
                <td className={`text-right font-semibold tabular-nums ${shade}`}>{formatPct(row.totals?.[metric]?.achievement_pct)}</td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Key for the status dots used in the grid. */
export function BillingGridLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#6b7280]">
      {Object.entries(MARKERS).map(([status, m]) => (
        <span key={status} className="inline-flex items-center gap-1.5"><Dot status={status} />{m.label}</span>
      ))}
      <span>No dot: locked, or not open yet</span>
    </div>
  );
}
