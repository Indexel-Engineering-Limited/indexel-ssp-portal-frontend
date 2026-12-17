import EntryStatusBadge from "./EntryStatusBadge";
import { formatDate, formatDateTime, formatInr } from "../../utils/salesBilling";

/** Header block for admin modals: which entry, whose, its status and current amount. */
export default function EntrySummaryBox({ entry }) {
  return (
    <div className="mb-4 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="m-0 text-[14px] font-semibold text-[#111827]">{entry.entry_label}</p>
          {entry.sales_person_name && <p className="m-0 text-[12.5px] text-[#374151]">{entry.sales_person_name}</p>}
        </div>
        <EntryStatusBadge entry={entry} />
      </div>
      <dl className="m-0 mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[12.5px]">
        <div><dt className="inline text-[#6b7280]">Current amount: </dt><dd className="inline font-semibold tabular-nums">{formatInr(entry.amount_crore)}</dd> <span className="text-[11px] text-[#6b7280]">without GST</span></div>
        {entry.due_date && <div><dt className="inline text-[#6b7280]">Due: </dt><dd className="inline">{formatDate(entry.due_date)}</dd></div>}
        {entry.unlocked_until && <div><dt className="inline text-[#6b7280]">Last unlock ends: </dt><dd className="inline">{formatDateTime(entry.unlocked_until)}</dd></div>}
      </dl>
    </div>
  );
}
