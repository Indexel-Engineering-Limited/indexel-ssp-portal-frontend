import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { EmptyState } from "../ui/ix";
import ShortfallValue from "./ShortfallValue";
import { METRICS, formatRupees, formatDate, formatPct } from "../../utils/salesBilling";

// Name, then the same four columns for billing and for booking. get() reads the value to show and sort by.
const PERSON_COLUMNS = [
  { key: "name", label: "Sales person", text: true, get: (r) => r.name },
  ...METRICS.flatMap(({ key: metric, label: group }) => [
    { key: `${metric}.estimate`, group, label: "Estimate", format: formatRupees, get: (r) => r[metric]?.estimate },
    { key: `${metric}.actual`, group, label: "Actual", format: formatRupees, get: (r) => r[metric]?.actual },
    { key: `${metric}.month_shortfall`, group, label: "Month shortfall", format: formatRupees, get: (r) => r[metric]?.month_shortfall },
    { key: `${metric}.achievement_pct`, group, label: "Achievement %", format: formatPct, get: (r) => r[metric]?.achievement_pct },
  ]),
];

const firstOfGroup = (columns, i) => i > 0 && columns[i].group && columns[i].group !== columns[i - 1].group;
const groupBorder = "border-l border-[#E5E7EB]";

/** Header row naming the Billing and Booking column groups. lead: cells before the first group. */
function GroupHeaderRow({ lead }) {
  return (
    <tr>
      {lead}
      {METRICS.map((m) => <th key={m.key} colSpan={4} className={`${groupBorder} text-center`}>{m.label}</th>)}
    </tr>
  );
}

// Empty values always sort last, whichever way the column is sorted
function compare(a, b, column, dir) {
  const va = column.get(a);
  const vb = column.get(b);
  const emptyA = va === null || va === undefined;
  const emptyB = vb === null || vb === undefined;
  if (emptyA || emptyB) return emptyA === emptyB ? 0 : emptyA ? 1 : -1;
  const diff = column.text ? String(va).localeCompare(String(vb)) : Number(va) - Number(vb);
  return dir === "asc" ? diff : -diff;
}

/** Billing and booking estimate, actual, month shortfall and achievement % per sales person; every column sorts. */
export function SalesPersonTable({ rows }) {
  const [sort, setSort] = useState({ key: "name", dir: "asc" });
  const column = PERSON_COLUMNS.find((c) => c.key === sort.key) ?? PERSON_COLUMNS[0];
  const sorted = useMemo(
    () => [...rows].sort((a, b) => compare(a, b, column, sort.dir)),
    [rows, sort, column],
  );

  const toggle = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "name" ? "asc" : "desc" }));

  if (!rows.length) return <EmptyState icon="group_off" title="No sales persons" description="No billing figures for this selection." />;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[960px]">
        <thead>
          <GroupHeaderRow lead={<th />} />
          <tr>
            {PERSON_COLUMNS.map((c, i) => {
              const active = sort.key === c.key;
              const Icon = active ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
              return (
                <th
                  key={c.key}
                  className={`${c.text ? "text-left" : "text-right"} ${firstOfGroup(PERSON_COLUMNS, i) ? groupBorder : ""}`}
                  aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button
                    type="button"
                    onClick={() => toggle(c.key)}
                    className={`inline-flex items-center gap-1 uppercase hover:text-[#111827] ${active ? "text-[#111827]" : ""}`}
                  >
                    {c.label}
                    <Icon size={12} strokeWidth={2.2} className={active ? "" : "opacity-50"} />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.user_id}>
              <td>
                <span className="flex items-center gap-2 font-medium">
                  {r.name}
                  {!r.is_active && <span className="ix-badge ix-badge-gray">Inactive</span>}
                </span>
              </td>
              {PERSON_COLUMNS.slice(1).map((c, i) => (
                <td key={c.key} className={`text-right tabular-nums ${firstOfGroup(PERSON_COLUMNS, i + 1) ? groupBorder : ""}`}>{c.format(c.get(r))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Quarter estimate, actual, quarter shortfall (or its note) and achievement %, for billing and booking, per sales person and quarter. */
export function QuarterTable({ rows, fyLabel, showName }) {
  if (!rows.length) return <EmptyState icon="date_range" title="No quarters" description="No quarter in this selection is part of Sales Billing." />;
  return (
    <div className="overflow-x-auto">
      <table className={showName ? "min-w-[980px]" : "min-w-[860px]"}>
        <thead>
          <GroupHeaderRow lead={<th colSpan={showName ? 2 : 1} />} />
          <tr>
            {showName && <th className="text-left">Sales person</th>}
            <th className="text-left">Quarter</th>
            {METRICS.map((m) => [
              <th key={`${m.key}-e`} className={`text-right ${groupBorder}`}>Estimate</th>,
              <th key={`${m.key}-a`} className="text-right">Actual</th>,
              <th key={`${m.key}-s`} className="text-right">Quarter shortfall</th>,
              <th key={`${m.key}-p`} className="text-right">Achievement %</th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={`${q.user_id}-${q.period_start}`}>
              {showName && <td className="font-medium">{q.name}</td>}
              <td className="whitespace-nowrap">{q.quarter} FY {fyLabel}</td>
              {METRICS.map(({ key }) => {
                const f = q[key] ?? {};
                return [
                  <td key={`${key}-e`} className={`text-right tabular-nums ${groupBorder}`}>{formatRupees(f.estimate)}</td>,
                  <td key={`${key}-a`} className="text-right tabular-nums">
                    {formatRupees(f.actual)}
                    {f.actuals_submitted < 3 && <span className="ml-1 text-[11px] text-[#6b7280]">({f.actuals_submitted ?? 0}/3)</span>}
                  </td>,
                  <td key={`${key}-s`} className="text-right"><ShortfallValue value={f.shortfall} note={f.shortfall_note} /></td>,
                  <td key={`${key}-p`} className="text-right tabular-nums">{formatPct(f.achievement_pct)}</td>,
                ];
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Entries not submitted whose due date has arrived. */
export function PendingList({ rows, showName }) {
  if (!rows.length) return <EmptyState icon="task_alt" title="Nothing pending" />;
  return (
    <div className="overflow-x-auto">
      <table className={showName ? "min-w-[520px]" : "min-w-full"}>
        <thead>
          <tr>
            {showName && <th className="text-left">Sales person</th>}
            <th className="text-left">Entry</th>
            <th className="text-left">Due date</th>
            <th className="text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={`${p.user_id}-${p.entry_type}-${p.period_start}`}>
              {showName && <td className="font-medium">{p.name}</td>}
              <td>{p.entry_label}</td>
              <td className="whitespace-nowrap">{formatDate(p.due_date)}</td>
              <td>
                {p.overdue
                  ? <span className="ix-badge ix-badge-red">Overdue</span>
                  : <span className="ix-badge ix-badge-yellow">Due today</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
