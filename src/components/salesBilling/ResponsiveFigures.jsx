/**
 * A list of figure rows: a table from md up, stacked cards on a phone
 * (so My billing never scrolls sideways at 360 px).
 * columns: [{ key, label, render(row), align? }]
 */
export default function ResponsiveFigures({ rows, rowKey, rowLabel, firstHeader, columns, empty = "Nothing to show yet." }) {
  if (!rows.length) return <p className="px-4 py-6 text-center text-[13px] text-[#6b7280]">{empty}</p>;

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full">
          <thead>
            <tr>
              <th className="text-left">{firstHeader}</th>
              {columns.map((c) => <th key={c.key} className={c.align === "left" ? "text-left" : "text-right"}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                <td className="font-medium whitespace-nowrap">{rowLabel(row)}</td>
                {columns.map((c) => (
                  <td key={c.key} className={`${c.align === "left" ? "text-left" : "text-right"} tabular-nums`}>{c.render(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="m-0 list-none divide-y divide-[#EEF0F3] p-0 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="px-4 py-3">
            <p className="mb-1.5 text-[13.5px] font-semibold text-[#111827]">{rowLabel(row)}</p>
            <dl className="m-0 flex flex-wrap gap-y-2">
              {columns.map((c) => (
                <div key={c.key} className="w-1/2 min-w-0 pr-2">
                  <dt className="text-[11px] text-[#6b7280]">{c.label}</dt>
                  <dd className="m-0 text-[13.5px] font-medium tabular-nums text-[#111827]">{c.render(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
