/** Consecutive columns with the same `group`, e.g. [{ group: "Billing", columns: [...] }, ...]. */
function columnGroups(columns) {
  const groups = [];
  columns.forEach((c) => {
    const last = groups[groups.length - 1];
    if (last && last.group === c.group) last.columns.push(c);
    else groups.push({ group: c.group, columns: [c] });
  });
  return groups;
}

/**
 * A list of figure rows: a table from md up, stacked cards on a phone
 * (so My billing never scrolls sideways at 360 px).
 * columns: [{ key, label, render(row), align?, group? }]. Columns with a `group`
 * ("Billing", "Booking") get a heading spanning them in the table and in each card.
 */
export default function ResponsiveFigures({ rows, rowKey, rowLabel, firstHeader, columns, empty = "Nothing to show yet." }) {
  if (!rows.length) return <p className="px-4 py-6 text-center text-[13px] text-[#6b7280]">{empty}</p>;

  const groups = columnGroups(columns);
  const grouped = groups.some((g) => g.group);
  const startsGroup = (c) => grouped && groups.some((g) => g.columns[0] === c);

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full">
          <thead>
            {grouped && (
              <tr>
                <th rowSpan={2} className="text-left align-bottom">{firstHeader}</th>
                {groups.map((g, i) => (
                  <th key={`${g.group}-${i}`} colSpan={g.columns.length} className="border-l border-[#E5E7EB] text-center">{g.group}</th>
                ))}
              </tr>
            )}
            <tr>
              {!grouped && <th className="text-left">{firstHeader}</th>}
              {columns.map((c) => (
                <th key={c.key} className={`${c.align === "left" ? "text-left" : "text-right"} ${startsGroup(c) ? "border-l border-[#E5E7EB]" : ""}`}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                <td className="font-medium whitespace-nowrap">{rowLabel(row)}</td>
                {columns.map((c) => (
                  <td key={c.key} className={`${c.align === "left" ? "text-left" : "text-right"} tabular-nums ${startsGroup(c) ? "border-l border-[#E5E7EB]" : ""}`}>{c.render(row)}</td>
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
            {groups.map((g, i) => (
              <div key={`${g.group}-${i}`} className={i > 0 ? "mt-2.5" : ""}>
                {g.group && <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#374151]">{g.group}</p>}
                <dl className="m-0 flex flex-wrap gap-y-2">
                  {g.columns.map((c) => (
                    <div key={c.key} className="w-1/2 min-w-0 pr-2">
                      <dt className="text-[11px] text-[#6b7280]">{c.label}</dt>
                      <dd className="m-0 text-[13.5px] font-medium tabular-nums text-[#111827]">{c.render(row)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}
