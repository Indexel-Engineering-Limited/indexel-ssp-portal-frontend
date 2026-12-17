import { formatRupees } from "../../utils/salesBilling";

/**
 * A month or quarter shortfall as sent by the server. When `value` is null the
 * server's note ("Actual pending", "Actuals pending", "Estimate missing") is shown instead.
 */
export default function ShortfallValue({ value, note }) {
  if (value !== null && value !== undefined) return <span className="tabular-nums">{formatRupees(value)}</span>;
  if (note) return <span className="text-[11.5px] italic text-[#6b7280] whitespace-nowrap">{note}</span>;
  return <span className="text-[#6b7280]">—</span>;
}
