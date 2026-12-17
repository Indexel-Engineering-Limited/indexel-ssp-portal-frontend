import { Lock } from "lucide-react";
import { formatDate, formatDateTime, showsLock } from "../../utils/salesBilling";

const STATUS_CLASS = {
  "Not open": "ix-badge-gray",
  Pending: "ix-badge-yellow",
  Submitted: "ix-badge-blue",
  Late: "ix-badge-orange",
  Locked: "ix-badge-gray",
};

/** The status pill alone. */
export default function EntryStatusBadge({ entry }) {
  if (!entry?.status) return <span className="text-[#6b7280]">—</span>;
  return (
    <span className={`ix-badge ${STATUS_CLASS[entry.status] ?? "ix-badge-gray"} gap-1 whitespace-nowrap`}>
      {showsLock(entry) && <Lock size={11} strokeWidth={2.4} aria-label="Locked" />}
      {entry.status}
    </span>
  );
}

/** The extra line that goes with a status, or null. */
export function EntryStatusNote({ entry, className = "" }) {
  if (!entry) return null;
  if (entry.status === "Not open" && entry.opens_on) {
    return <p className={`text-[12px] text-[#6b7280] ${className}`}>Opens {formatDate(entry.opens_on)}</p>;
  }
  if (entry.status === "Pending" && entry.overdue) {
    return <p className={`text-[12px] font-semibold text-[#ba1a1a] ${className}`}>Overdue – will be marked Late</p>;
  }
  if (entry.unlocked && entry.unlocked_until) {
    return <p className={`text-[12px] font-medium text-[#285598] ${className}`}>Unlocked until {formatDateTime(entry.unlocked_until)}</p>;
  }
  return null;
}
