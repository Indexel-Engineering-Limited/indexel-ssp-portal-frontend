import { useCallback, useMemo, useState } from "react";
import { Alert, EmptyState, LoadingState } from "../../components/ui/ix";
import SearchableSelect from "../../components/ui/SearchableSelect";
import BillingSummary from "../../components/salesBilling/BillingSummary";
import CorrectEntryModal from "../../components/salesBilling/CorrectEntryModal";
import EntryCard from "../../components/salesBilling/EntryCard";
import { getBillingSalesPersons, getMyBilling, saveMyEntry } from "../../services/salesBillingService";
import { QUARTERS, errorText, fyOptions, monthOf, quarterOfMonth, rupeeMessage, toApiAmounts } from "../../utils/salesBilling";
import { useSalesBilling } from "./salesBillingContext";
import useLoader from "../../hooks/useLoader";
import useQueryFilters from "../../hooks/useQueryFilters";

// Remount a card when the server's copy (or the sales person shown) changes, so its input shows the saved value
const cardKey = (e, userId) => `${userId}|${e.entry_type}|${e.period_start}|${e.status}|${e.updated_at ?? ""}`;

function SectionTitle({ title, count, hint }) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2">
        <h2 className="m-0 text-[16px] font-semibold text-[#111827]">{title}</h2>
        {count > 0 && <span className="ix-badge ix-badge-blue">{count}</span>}
      </div>
      {hint && <p className="m-0 mt-0.5 text-[12.5px] text-[#6b7280]">{hint}</p>}
    </div>
  );
}

/** Admin only: whose billing to show. "Me" (empty value) is offered when the admin is also a sales person. */
function SalesPersonPicker({ access, persons, value, onChange }) {
  const options = [
    ...(access.is_sales_person ? [{ value: "", label: "Me" }] : []),
    ...(persons.data ?? [])
      .filter((p) => !(access.is_sales_person && p.user_id === access.user_id))
      .map((p) => ({ value: String(p.user_id), label: p.name, sub: p.is_active ? undefined : "Inactive" })),
  ];

  return (
    <div className="rounded-xl border border-[#c5d3e4]/20 bg-[#f8fafd] p-3 shadow-sm">
      <div className="flex w-full flex-col gap-1 sm:w-72">
        <span className="text-[11.5px] font-semibold text-[#374151]">Sales person</span>
        <SearchableSelect
          options={options}
          value={value === "" ? "" : String(value)}
          onChange={(v) => onChange(v === "" ? "" : Number(v))}
          placeholder={access.is_sales_person ? "Me" : "Select a sales person"}
          loading={persons.loading}
          emptyText="No sales persons found"
        />
      </div>
      {persons.error && <p className="m-0 mt-2 text-[12px] text-[#ba1a1a]">{errorText(persons.error, "Could not load sales persons.")}</p>}
    </div>
  );
}

export default function MyBillingPage() {
  const { access, showToast } = useSalesBilling();
  const isAdmin = Boolean(access.is_admin);
  const [fy, setFy] = useState(access.current_fy);
  const [filters, setFilters] = useQueryFilters(["user_id"]);
  // Admins can open any sales person's billing (?user_id=); everyone else always gets their own
  const userId = isAdmin ? filters.user_id : "";
  const needsChoice = isAdmin && userId === "" && !access.is_sales_person;
  const [correcting, setCorrecting] = useState(null);

  const persons = useLoader(isAdmin ? getBillingSalesPersons : null);
  const load = useCallback(() => getMyBilling(fy, userId), [fy, userId]);
  const { data, error, loading, reload } = useLoader(needsChoice ? null : load);

  const adminMode = data?.mode === "admin";
  const whose = adminMode ? `${data.name}'s` : "My";

  const submit = useCallback(async (entry, amounts) => {
    const { message } = await saveMyEntry({ entry_type: entry.entry_type, period_start: entry.period_start, ...toApiAmounts(amounts) });
    showToast("success", rupeeMessage(message) || `${entry.entry_label} saved`);
    reload();
  }, [showToast, reload]);

  // Admin entering for a sales person goes through the correction endpoint, which needs a reason
  const editAsAdmin = useCallback((entry) => {
    setCorrecting({ ...entry, user_id: data.user_id, sales_person_name: data.name });
  }, [data]);

  const cardActions = adminMode ? { onAdminEdit: editAsAdmin } : { onSubmit: submit };

  const groups = useMemo(() => {
    const byQuarter = new Map();
    (data?.entries ?? []).forEach((e) => {
      const q = quarterOfMonth(monthOf(e.period_start));
      if (!byQuarter.has(q)) byQuarter.set(q, []);
      byQuarter.get(q).push(e);
    });
    return [...byQuarter.entries()].map(([quarter, entries]) => ({ quarter, entries }));
  }, [data]);

  const picker = isAdmin && (
    <SalesPersonPicker access={access} persons={persons} value={userId} onChange={(v) => setFilters({ user_id: v })} />
  );

  if (needsChoice) {
    return (
      <div className="flex min-w-0 flex-col gap-5">
        {picker}
        <EmptyState icon="person_search" title="Choose a sales person" description="Pick a sales person to see their billing and booking. As Admin you can enter or correct their entries with a reason." />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-w-0 flex-col gap-5">
        {picker}
        {error ? (
          <Alert type="error">
            {errorText(error, "Could not load the billing.")}{" "}
            <button type="button" onClick={reload} className="font-semibold underline">Retry</button>
          </Alert>
        ) : (
          <LoadingState text="Loading billing…" />
        )}
      </div>
    );
  }

  const dueNow = data.due_now ?? [];
  const upcoming = data.upcoming ?? [];

  return (
    <div className={`flex min-w-0 flex-col gap-7 transition-opacity ${loading ? "opacity-70" : ""}`}>
      {picker}

      {adminMode && (
        <Alert type="info">Viewing {data.name}&apos;s billing as Admin. Changes need a reason and are saved in the history.</Alert>
      )}

      {data.is_active === false && (
        <Alert type="warning">
          {adminMode ? `${data.name}'s sales person role is inactive.` : "Your sales person role is inactive."}{" "}
          Entries are kept, but no new ones are asked for.
        </Alert>
      )}

      <section>
        <SectionTitle title="Due now" count={dueNow.length} hint="Due today or overdue. Overdue entries can still be submitted once and are marked Late." />
        {dueNow.length === 0 ? (
          <div className="ix-card flex items-center gap-2 p-4 text-[13px] text-[#24734F]">
            <span className="material-symbols-outlined text-[18px]">task_alt</span>
            {adminMode ? `Nothing is due right now for ${data.name}.` : "Nothing is due right now. You are up to date."}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {dueNow.map((e) => <EntryCard key={cardKey(e, data.user_id)} entry={e} {...cardActions} emphasis="high" disabled={loading} />)}
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <SectionTitle title="Open for early submission" count={upcoming.length} hint="Not due yet. These can be entered now and changed until the due date." />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((e) => <EntryCard key={cardKey(e, data.user_id)} entry={e} {...cardActions} emphasis="low" disabled={loading} />)}
          </div>
        </section>
      )}

      <section className="ix-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="m-0 text-[15px] font-semibold text-[#111827]">{whose} entries for FY {data.fy_label}</h2>
            <p className="m-0 text-[12px] text-[#6b7280]">
              {adminMode
                ? "Enter or correct any open entry. A reason is required and saved in the history."
                : "Each entry takes billing and booking. Entries you can still change have amount boxes; the others are read-only."}
            </p>
          </div>
          <select
            aria-label="Financial year"
            value={fy}
            onChange={(e) => setFy(Number(e.target.value))}
            className="ix-input ix-select w-full! sm:w-auto!"
          >
            {fyOptions(access.current_fy).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        {groups.length === 0 ? (
          <p className="border-t border-[#E5E7EB] px-4 py-8 text-center text-[13px] text-[#6b7280]">
            No entries for FY {data.fy_label}. Sales Billing starts from January 2027 (Q4 FY 2026-27).
          </p>
        ) : (
          groups.map(({ quarter, entries }) => (
            <div key={quarter} className="border-t border-[#E5E7EB]">
              <p className="m-0 bg-[#F7F8FA] px-4 py-2 text-[12px] font-semibold text-[#374151] sm:px-5">
                Q{quarter} FY {data.fy_label} <span className="font-normal text-[#6b7280]">· {QUARTERS[quarter - 1].range}</span>
              </p>
              <div className="divide-y divide-[#EEF0F3] px-4 sm:px-5">
                {entries.map((e) => <EntryCard key={cardKey(e, data.user_id)} entry={e} {...cardActions} layout="row" disabled={loading} />)}
              </div>
            </div>
          ))
        )}
      </section>

      <BillingSummary summary={data.summary} fyLabel={data.fy_label} />

      {correcting && (
        <CorrectEntryModal
          entry={correcting}
          onClose={() => setCorrecting(null)}
          onDone={(message) => {
            setCorrecting(null);
            showToast("success", message);
            reload();
          }}
        />
      )}
    </div>
  );
}
