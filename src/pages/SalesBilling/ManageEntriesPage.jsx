import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Alert, Btn, EmptyState, LoadingState, SectionHeader } from "../../components/ui/ix";
import AddMissingEntryModal from "../../components/salesBilling/AddMissingEntryModal";
import BillingFilters from "../../components/salesBilling/BillingFilters";
import EntryActionModals from "../../components/salesBilling/EntryActionModals";
import HistoryTable from "../../components/salesBilling/HistoryTable";
import ManageEntryList from "../../components/salesBilling/ManageEntryList";
import useLoader from "../../hooks/useLoader";
import useQueryFilters from "../../hooks/useQueryFilters";
import { getBillingEntries, getBillingHistory, getBillingSalesPersons } from "../../services/salesBillingService";
import { FIRST_FY, entrySlotsForRow, errorText, fyLabel as toFyLabel } from "../../utils/salesBilling";
import { useSalesBilling } from "./salesBillingContext";

function LoadError({ error, onRetry, fallback }) {
  return (
    <div className="p-4">
      <Alert type="error">
        {errorText(error, fallback)}{" "}
        <button type="button" onClick={onRetry} className="font-semibold underline">Retry</button>
      </Alert>
    </div>
  );
}

export default function ManageEntriesPage() {
  const { access, showToast } = useSalesBilling();
  const [filters, setFilters] = useQueryFilters(["user_id", "fy"], { fy: access.current_fy });
  const fy = Math.max(FIRST_FY, filters.fy);
  const userId = filters.user_id;
  const fyText = toFyLabel(fy);

  const persons = useLoader(getBillingSalesPersons);
  const loadEntries = useMemo(() => (userId === "" ? null : () => getBillingEntries({ fy, user_id: userId })), [fy, userId]);
  const loadHistory = useMemo(() => (userId === "" ? null : () => getBillingHistory({ user_id: userId, fy })), [fy, userId]);
  const entries = useLoader(loadEntries);
  const history = useLoader(loadHistory);

  const [action, setAction] = useState(null);
  const [adding, setAdding] = useState(false);

  const row = entries.data?.rows?.find((r) => r.user_id === userId) ?? null;
  const slots = useMemo(() => (row ? entrySlotsForRow(row) : []), [row]);
  const person = persons.data?.find((p) => p.user_id === userId);
  const personName = row?.name ?? person?.name ?? "";

  function handleDone(message) {
    setAction(null);
    setAdding(false);
    showToast("success", message);
    entries.reload();
    history.reload();
  }

  return (
    <>
      <BillingFilters
        fy={fy}
        currentFy={access.current_fy}
        onFyChange={(v) => setFilters({ fy: v })}
        salesPersons={persons.data}
        salesPersonsLoading={persons.loading}
        userId={userId}
        userRequired
        onUserChange={(v) => setFilters({ user_id: v })}
      />
      {persons.error && <div className="mb-3"><Alert type="warning">Sales person list: {errorText(persons.error)}</Alert></div>}

      {userId === "" ? (
        <div className="ix-card">
          <EmptyState icon="person_search" title="Pick a sales person" description="Choose a sales person and FY to see their entries, unlock or correct them, and see the change history." />
        </div>
      ) : (
        <div className={`flex min-w-0 flex-col gap-5 transition-opacity ${entries.loading && entries.data ? "opacity-60" : ""}`}>
          <section className="ix-card overflow-hidden">
            <SectionHeader
              title={<>Entries · {personName || "Sales person"} · FY {fyText}{row && !row.is_active && <span className="ix-badge ix-badge-gray ml-2">Inactive</span>}</>}
              actions={row && (
                <Btn size="sm" type="button" onClick={() => setAdding(true)}>
                  <Plus size={14} /> Add missing entry
                </Btn>
              )}
            />
            {!row ? (
              entries.error
                ? <LoadError error={entries.error} onRetry={entries.reload} fallback="Could not load entries." />
                : entries.loading || entries.data === undefined
                  ? <LoadingState text="Loading entries…" />
                  : <EmptyState icon="person_off" title="Not a sales person" description="This user has no Sales person role." />
            ) : (
              <ManageEntryList slots={slots} fyLabel={fyText} onAction={(type, entry) => setAction({ type, entry })} />
            )}
          </section>

          <section className="ix-card overflow-hidden">
            <SectionHeader title={`Change history · FY ${fyText}`} actions={<span className="text-[12px] text-[#6b7280]">Newest first</span>} />
            {!history.data ? (
              history.error
                ? <LoadError error={history.error} onRetry={history.reload} fallback="Could not load the history." />
                : <LoadingState text="Loading history…" />
            ) : (
              <HistoryTable rows={history.data} empty="No unlocks or corrections in this FY yet." />
            )}
          </section>
        </div>
      )}

      <EntryActionModals action={action} todayIst={access.today_ist} onClose={() => setAction(null)} onDone={handleDone} />
      {adding && row && (
        <AddMissingEntryModal
          userId={userId}
          salesPersonName={personName}
          fyLabel={fyText}
          slots={slots.filter((s) => !s.entry_id)}
          onClose={() => setAdding(false)}
          onDone={handleDone}
        />
      )}
    </>
  );
}
