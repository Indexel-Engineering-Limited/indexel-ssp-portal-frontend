// Approximate advance (in em) of each character in the KPI value font, rounded up
// so the estimate errs wide: commas and points are narrow, everything else ~ a digit.
const ADVANCE = { ",": 0.28, ".": 0.28, "₹": 0.66 };
const widthInEm = (text) => [...String(text ?? "")].reduce((sum, ch) => sum + (ADVANCE[ch] ?? 0.64), 0);

/**
 * KPI card for a rupee amount (same look as KPICard). The value shrinks from 30px
 * down to 14px so it fits the card's width; it is sized for the widest of `fitTo`,
 * so a row of cards passing the same list shares one font size.
 */
export default function AmountKpiCard({ label, value, sub, fitTo = [value] }) {
  const ems = Math.max(1, ...fitTo.map(widthInEm)).toFixed(2);
  return (
    <div className="ix-kpi-card min-w-0">
      <p className="ix-kpi-label">{label}</p>
      <div style={{ containerType: "inline-size" }}>
        <p
          className="ix-kpi-value"
          style={{ marginTop: 6, fontSize: `max(14px, min(30px, calc(100cqi / ${ems})))`, overflowWrap: "anywhere" }}
        >
          {value}
        </p>
      </div>
      {sub && <p style={{ fontSize: 12, marginTop: 4, color: "var(--ix-gray-500)" }}>{sub}</p>}
    </div>
  );
}
