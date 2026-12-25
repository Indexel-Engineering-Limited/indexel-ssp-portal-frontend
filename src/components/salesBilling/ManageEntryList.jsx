import { History, LockOpen, Pencil } from "lucide-react";
import { Btn } from "../ui/ix";
import EntryStatusBadge from "./EntryStatusBadge";
import { METRICS, QUARTERS, UNIT, formatRupees, formatDate, isUnlockable } from "../../utils/salesBilling";

/**
 * Admin list of one sales person's entries for an FY (from entrySlotsForRow):
 * billing and booking, status, due date and Unlock / Correct / History actions.
 */
export default function ManageEntryList({ slots, fyLabel, onAction }) {
  const visible = slots.filter((s) => s.expected || s.entry_id);
  if (!visible.length) {
    return <p className="px-4 py-8 text-center text-[13px] text-[#6b7280]">No entries are expected from this sales person in FY {fyLabel}. Use “Add missing entry” to enter one.</p>;
  }

  const quarters = [...new Set(visible.map((s) => s.quarter))];

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[860px]">
        <thead>
          <tr>
            <th className="text-left">Entry</th>
            {METRICS.map((m) => <th key={m.key} className="text-right">{m.label} · {UNIT}</th>)}
            <th className="text-left">Status</th>
            <th className="text-left">Due date</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        {quarters.map((q) => (
          <tbody key={q}>
            <tr>
              <td colSpan={4 + METRICS.length} className="bg-[#F7F8FA] text-[12px] font-semibold text-[#374151]">
                Q{q} FY {fyLabel} <span className="font-normal text-[#6b7280]">· {QUARTERS[q - 1].range}</span>
              </td>
            </tr>
            {visible.filter((s) => s.quarter === q).map((s) => (
              <tr key={`${s.entry_type}|${s.period_start}`}>
                <td className="whitespace-nowrap font-medium">{s.entry_label}</td>
                {METRICS.map((m) => <td key={m.key} className="text-right tabular-nums">{formatRupees(s[`${m.key}_crore`])}</td>)}
                <td><EntryStatusBadge entry={s} /></td>
                <td className="whitespace-nowrap">{formatDate(s.due_date)}</td>
                <td>
                  <div className="flex justify-end gap-1.5">
                    {s.entry_id && isUnlockable(s.status) && (
                      <Btn size="sm" variant="secondary" type="button" onClick={() => onAction("unlock", s)}>
                        <LockOpen size={13} /> Unlock
                      </Btn>
                    )}
                    <Btn size="sm" variant="secondary" type="button" onClick={() => onAction("correct", s)}>
                      <Pencil size={13} /> {s.entry_id ? "Correct amounts" : "Enter amounts"}
                    </Btn>
                    {s.entry_id && (
                      <Btn size="sm" variant="ghost" type="button" onClick={() => onAction("history", s)}>
                        <History size={13} /> History
                      </Btn>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
