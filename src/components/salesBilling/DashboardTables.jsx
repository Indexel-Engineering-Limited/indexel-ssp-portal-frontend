import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { EmptyState } from "../ui/ix";
import ShortfallValue from "./ShortfallValue";
import { formatRupees, formatDate, formatPct } from "../../utils/salesBilling";

const PERSON_COLUMNS = [
  { key: "name", label: "Sales person", text: true },
  { key: "estimate", label: "Estimate", format: formatRupees },
  { key: "actual", label: "Actual", format: formatRupees },
  { key: "month_shortfall", label: "Month shortfall", format: formatRupees },
  { key: "achievement_pct", label: "Achievement %", format: formatPct },
];

// Empty values always sort last, whichever way the column is sorted
function compare(a, b, key, dir, text) {
  const va = a[key];
  const vb = b[key];
  const emptyA = va === null || va === undefined;
  const emptyB = vb === null || vb === undefined;
  if (emptyA || emptyB) return emptyA === emptyB ? 0 : emptyA ? 1 : -1;
  const diff = text ? String(va).localeCompare(String(vb)) : Number(va) - Number(vb);
  return dir === "asc" ? diff : -diff;
}

/** Estimate, actual, month shortfall and achievement % per sales person; every column sorts. */
export function SalesPersonTable({ rows }) {
  const [sort, setSort] = useState({ key: "name", dir: "asc" });
  const column = PERSON_COLUMNS.find((c) => c.key === sort.key);
  const sorted = useMemo(
    () => [...rows].sort((a, b) => compare(a, b, sort.key, sort.dir, column?.text)),
    [rows, sort, column],
  );

  const toggle = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "name" ? "asc" : "desc" }));

  if (!rows.length) return <EmptyState icon="group_off" title="No sales persons" description="No billing figures for this selection." />;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[560px]">
        <thead>
          <tr>
            {PERSON_COLUMNS.map((c) => {
              const active = sort.key === c.key;
              const Icon = active ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
              return (
                <th key={c.key} className={c.text ? "text-left" : "text-right"} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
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
              {PERSON_COLUMNS.slice(1).map((c) => (
                <td key={c.key} className="text-right tabular-nums">{c.format(r[c.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Quarter estimate, actual and quarter shortfall (or its note) per sales person and quarter. */
export function QuarterTable({ rows, fyLabel, showName }) {
  if (!rows.length) return <EmptyState icon="date_range" title="No quarters" description="No quarter in this selection is part of Sales Billing." />;
  return (
    <div className="overflow-x-auto">
      <table className={showName ? "min-w-[620px]" : "min-w-full"}>
        <thead>
          <tr>
            {showName && <th className="text-left">Sales person</th>}
            <th className="text-left">Quarter</th>
            <th className="text-right">Quarter estimate</th>
            <th className="text-right">Quarter actual</th>
            <th className="text-right">Quarter shortfall</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={`${q.user_id}-${q.period_start}`}>
              {showName && <td className="font-medium">{q.name}</td>}
              <td className="whitespace-nowrap">{q.quarter} FY {fyLabel}</td>
              <td className="text-right tabular-nums">{formatRupees(q.estimate)}</td>
              <td className="text-right tabular-nums">
                {formatRupees(q.actual)}
                {q.actuals_submitted < 3 && <span className="ml-1 text-[11px] text-[#6b7280]">({q.actuals_submitted ?? 0}/3 months)</span>}
              </td>
              <td className="text-right"><ShortfallValue value={q.shortfall} note={q.shortfall_note} /></td>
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
