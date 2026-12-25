import AmountInput from "./AmountInput";
import { METRICS, amountLabel } from "../../utils/salesBilling";

/**
 * The billing and booking amount boxes of one entry ("Estimated billing" /
 * "Estimated booking", or "Actual …" for a month actual).
 * values and errors are { billing, booking }; onChange(metric, text).
 * side: put the two boxes side by side from sm up (default), or always stack them.
 */
export default function AmountPairInput({ entryType, values, errors = {}, onChange, disabled = false, autoFocus = false, side = true }) {
  return (
    <div className={`grid min-w-0 gap-3 ${side ? "sm:grid-cols-2" : ""}`}>
      {METRICS.map((m, i) => (
        <AmountInput
          key={m.key}
          label={amountLabel(entryType, m.key)}
          value={values[m.key]}
          onChange={(v) => onChange(m.key, v)}
          error={errors[m.key]}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
        />
      ))}
    </div>
  );
}
