import { useId } from "react";
import { AMOUNT_HELP, formatTypedRupees } from "../../utils/salesBilling";

/**
 * Amount in whole rupees without GST, typed as text (inputMode numeric). Commas are allowed.
 * Validate with validateAmount(text, metric) and send toApiAmount(text): blank is not allowed, 0 is.
 * Entries use two of these (billing and booking) through AmountPairInput.
 */
export default function AmountInput({ value, onChange, error, label = "Amount", disabled = false, autoFocus = false, className = "" }) {
  const id = useId();
  const helpId = `${id}-help`;
  const typed = formatTypedRupees(value);
  return (
    <div className={`min-w-0 ${className}`}>
      {label && <label htmlFor={id} className="ix-label">{label}</label>}
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] font-medium text-[#6b7280]">₹</span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 200000"
          value={value}
          disabled={disabled}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={helpId}
          className={`ix-input min-h-[44px]! pl-7! text-[16px] tabular-nums sm:text-[14px] ${error ? "ix-input-error" : ""}`}
        />
      </div>
      <p id={helpId} className="mt-1 text-[11.5px] text-[#6b7280]">
        {typed && <><span className="font-semibold text-[#374151] tabular-nums">{typed}</span> · </>}
        {AMOUNT_HELP}
      </p>
      {error && <p className="ix-field-error" role="alert">{error}</p>}
    </div>
  );
}
