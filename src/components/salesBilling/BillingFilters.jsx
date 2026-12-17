import SearchableSelect from "../ui/SearchableSelect";
import { QUARTERS, fyOptions, monthOptions } from "../../utils/salesBilling";

const selectCls = "ix-input ix-select";

function Field({ label, className = "", children }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-[11.5px] font-semibold text-[#374151]">{label}</span>
      {children}
    </div>
  );
}

/**
 * FY / quarter / month / sales person filters. A control is shown only when its
 * change handler is passed. Values are numbers or "" (meaning "all").
 */
export default function BillingFilters({
  fy, onFyChange, currentFy,
  quarter = "", onQuarterChange,
  month = "", onMonthChange,
  salesPersons, salesPersonsLoading = false, userId = "", onUserChange, userRequired = false,
  onClear, children,
}) {
  const personOptions = [
    ...(userRequired ? [] : [{ value: "", label: "All sales persons" }]),
    ...(salesPersons ?? []).map((p) => ({ value: String(p.user_id), label: p.name, sub: p.is_active ? undefined : "Inactive" })),
  ];

  return (
    <div className="mb-4 rounded-xl border border-[#c5d3e4]/20 bg-[#f8fafd] p-3 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        {onUserChange && (
          <Field label={userRequired ? "Sales person *" : "Sales person"} className="w-full sm:w-64">
            <SearchableSelect
              options={personOptions}
              value={userId === "" ? "" : String(userId)}
              onChange={(v) => onUserChange(v === "" ? "" : Number(v))}
              placeholder={userRequired ? "Select a sales person" : "All sales persons"}
              loading={salesPersonsLoading}
              emptyText="No sales persons found"
            />
          </Field>
        )}

        <Field label="Financial year" className="w-full sm:w-40">
          <select value={fy} onChange={(e) => onFyChange(Number(e.target.value))} className={selectCls} aria-label="Financial year">
            {fyOptions(currentFy).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>

        {onQuarterChange && (
          <Field label="Quarter" className="w-full sm:w-40">
            <select
              value={quarter}
              onChange={(e) => onQuarterChange(e.target.value === "" ? "" : Number(e.target.value))}
              className={selectCls}
              aria-label="Quarter"
            >
              <option value="">All quarters</option>
              {QUARTERS.map((q) => <option key={q.value} value={q.value}>{q.label}</option>)}
            </select>
          </Field>
        )}

        {onMonthChange && (
          <Field label="Month" className="w-full sm:w-40">
            <select
              value={month}
              onChange={(e) => onMonthChange(e.target.value === "" ? "" : Number(e.target.value))}
              className={selectCls}
              aria-label="Month"
            >
              <option value="">{quarter ? "All months in quarter" : "All months"}</option>
              {monthOptions(fy, quarter || null).map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </Field>
        )}

        {children}

        {onClear && (
          <button type="button" onClick={onClear} className="inline-flex min-h-[40px] items-center gap-1 text-[12px] font-medium text-[#2d55a0] hover:underline">
            <span className="material-symbols-outlined text-[15px]">filter_alt_off</span>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
