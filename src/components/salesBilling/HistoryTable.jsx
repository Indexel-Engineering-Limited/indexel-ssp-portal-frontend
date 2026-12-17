import { UNIT, formatRupees, formatDateTime } from "../../utils/salesBilling";

const ACTIONS = {
  unlock: { label: "Unlock", cls: "ix-badge-blue" },
  correct: { label: "Correction", cls: "ix-badge-yellow" },
  edit_after_unlock: { label: "Edit after unlock", cls: "ix-badge-teal" },
};

function AmountChange({ row }) {
  if (row.action === "unlock") {
    return <span className="tabular-nums">{formatRupees(row.old_amount_crore)} <span className="text-[11px] text-[#6b7280]">(no change)</span></span>;
  }
  return (
    <span className="whitespace-nowrap tabular-nums">
      {formatRupees(row.old_amount_crore)} <span className="text-[#6b7280]">→</span> <strong>{formatRupees(row.new_amount_crore)}</strong>
    </span>
  );
}

/** Change history rows from /admin/history (newest first). */
export default function HistoryTable({ rows, showSalesPerson = false, empty = "No changes recorded yet." }) {
  if (!rows?.length) return <p className="px-4 py-8 text-center text-[13px] text-[#6b7280]">{empty}</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[760px]">
        <thead>
          <tr>
            <th className="text-left">When (IST)</th>
            {showSalesPerson && <th className="text-left">Sales person</th>}
            <th className="text-left">Entry</th>
            <th className="text-left">Action</th>
            <th className="text-left">Old → new · {UNIT}</th>
            <th className="text-left">Changed by</th>
            <th className="text-left">Reason</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const action = ACTIONS[row.action] ?? { label: row.action, cls: "ix-badge-gray" };
            return (
              <tr key={row.id}>
                <td className="whitespace-nowrap">{formatDateTime(row.changed_at)}</td>
                {showSalesPerson && <td className="whitespace-nowrap">{row.sales_person_name || "—"}</td>}
                <td className="whitespace-nowrap font-medium">{row.entry_label}</td>
                <td><span className={`ix-badge ${action.cls} whitespace-nowrap`}>{action.label}</span></td>
                <td><AmountChange row={row} /></td>
                <td className="whitespace-nowrap">{row.changed_by_name || "—"}</td>
                <td className="min-w-[200px] max-w-[360px] break-words">{row.reason || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
