import { useEffect, useRef, useState } from "react";
import { UNIT, formatInr, formatRupees, toRupees } from "../../utils/salesBilling";

// Validated pair (light surface): CVD ΔE 18.7, both ≥ 3:1 contrast. Orange stays reserved for "Late".
const SERIES = [
  { key: "estimate", label: "Estimate", color: "#0298CA" },
  { key: "actual", label: "Actual", color: "#285598" },
];

const HEIGHT = 260;
const M = { top: 12, right: 8, bottom: 28 };
const BAR_MAX = 24;
const GAP = 2;

/** Rounded 4px data end, square at the baseline. */
function barPath(x, y, w, h) {
  if (!(h > 0)) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/** Clean rupee ticks from 0 up to a round number at or above max. */
function niceTicks(max) {
  if (!(max > 0)) return [0, 100000, 200000];
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  const ticks = [];
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Math.round(v));
  return ticks;
}

const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const tickText = (rupees) => grouped.format(rupees);

/**
 * Estimate and actual per month, side by side, April → March, from /dashboard `monthly_chart`.
 * metric: "billing" or "booking" (each month has both). Months with in_module: false are drawn as empty slots.
 */
export default function MonthlyBarChart({ data = [], metric = "billing" }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(640);
  const [hover, setHover] = useState(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.floor(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The API sends ₹ crore; the bars and axis are in rupees
  const values = data.filter((d) => d.in_module).flatMap((d) => [toRupees(d[metric]?.estimate), toRupees(d[metric]?.actual)]).filter((v) => v !== null);
  const ticks = niceTicks(Math.max(0, ...values));
  const top = ticks[ticks.length - 1];
  // Room for the longest tick label (e.g. "1,00,00,000") at 11px
  const left = Math.ceil(Math.max(...ticks.map((t) => tickText(t).length)) * 6.4) + 14;

  const plotW = width - left - M.right;
  const plotH = HEIGHT - M.top - M.bottom;
  const band = data.length ? plotW / data.length : plotW;
  const barW = Math.max(3, Math.min(BAR_MAX, (band * 0.7 - GAP) / 2));
  const y = (v) => M.top + plotH - (v / top) * plotH;
  const shortLabels = band < 26;

  return (
    <div ref={wrapRef} className="w-full min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-[12px] text-[#374151]" aria-label="Legend">
          {SERIES.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-2.5 w-2.5" style={{ background: s.color, borderRadius: 2 }} />
              {s.label}
            </span>
          ))}
        </div>
        <button type="button" onClick={() => setShowTable((v) => !v)} className="text-[12px] font-medium text-[#2d55a0] hover:underline">
          {showTable ? "Show chart" : "Show as table"}
        </button>
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr><th className="text-left">Month</th><th className="text-right">Estimate</th><th className="text-right">Actual</th></tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.period_start}>
                  <td>{d.label}{!d.in_module && <span className="ml-1 text-[11px] text-[#6b7280]">(before Sales Billing)</span>}</td>
                  <td className="text-right tabular-nums">{d.in_module ? formatRupees(d[metric]?.estimate) : "—"}</td>
                  <td className="text-right tabular-nums">{d.in_module ? formatRupees(d[metric]?.actual) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="w-full">
          <svg
            width={width}
            height={HEIGHT}
            viewBox={`0 0 ${width} ${HEIGHT}`}
            role="img"
            aria-label={`Monthly ${metric} estimate and actual, ${UNIT}`}
            className="block max-w-full"
            onMouseLeave={() => setHover(null)}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#C9CED6" : "#EEF0F3"} strokeWidth={1} />
                <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#6B7280" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {tickText(t)}
                </text>
              </g>
            ))}

            {data.map((d, i) => {
              const x0 = left + i * band;
              const cx = x0 + band / 2;
              const pairX = cx - (barW * 2 + GAP) / 2;
              const label = shortLabels ? d.label.slice(0, 1) : d.label.slice(0, 3);
              const title = d.in_module
                ? `${d.label} · ${metric}\nEstimate: ${formatInr(d[metric]?.estimate)}\nActual: ${formatInr(d[metric]?.actual)}\n(without GST)`
                : `${d.label}: before Sales Billing started`;
              return (
                <g key={d.period_start} onMouseEnter={() => setHover(i)}>
                  <title>{title}</title>
                  {hover === i && d.in_module && <rect x={x0 + 1} y={M.top} width={band - 2} height={plotH} fill="#F3F6FB" />}
                  {d.in_module && SERIES.map((s, k) => {
                    const v = toRupees(d[metric]?.[s.key]);
                    if (v === null) return null;
                    return <path key={s.key} d={barPath(pairX + k * (barW + GAP), y(v), barW, y(0) - y(v))} fill={s.color} />;
                  })}
                  {/* Hit target: the whole band, larger than the bars */}
                  <rect x={x0} y={M.top} width={band} height={plotH + M.bottom} fill="transparent" />
                  <text x={cx} y={HEIGHT - 9} textAnchor="middle" fontSize={11} fill={d.in_module ? "#4B5058" : "#B4B9C2"}>{label}</text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
