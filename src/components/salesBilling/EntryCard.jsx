import { useState } from "react";
import { Lock } from "lucide-react";
import { Btn } from "../ui/ix";
import AmountInput from "./AmountInput";
import ConfirmModal from "./ConfirmModal";
import EntryStatusBadge, { EntryStatusNote } from "./EntryStatusBadge";
import {
  errorText, formatDate, formatDateTime, formatInr, formatTypedRupees, parseRupees, rupeesInputText, showsLock, toRupees, validateAmount,
} from "../../utils/salesBilling";

const hasValue = (v) => v !== null && v !== undefined;

function SubmittedLine({ entry, className = "" }) {
  if (!entry.submitted_at) return null;
  const updatedLater = entry.updated_at && Date.parse(entry.updated_at) - Date.parse(entry.submitted_at) > 60000;
  return (
    <p className={`text-[11.5px] text-[#6b7280] ${className}`}>
      Submitted {formatDateTime(entry.submitted_at)}
      {updatedLater && <> · Updated {formatDateTime(entry.updated_at)}</>}
    </p>
  );
}

function ReadOnlyAmount({ entry }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F7F8FA] px-3 py-2.5">
      <span className="text-[12px] text-[#6b7280]">Without GST</span>
      <span className="flex items-center gap-1.5 text-[15px] font-semibold tabular-nums text-[#111827]">
        {showsLock(entry) && <Lock size={13} strokeWidth={2.2} className="text-[#6b7280]" aria-label="Locked" />}
        {formatInr(entry.amount_crore)}
      </span>
    </div>
  );
}

/**
 * One entry slot with its status and, when the server says `can_submit`, an amount
 * input and Submit button. layout="card" for Due now / early submission, "row" for the FY list.
 * onSubmit(entry, amountText) must return a promise; a rejection is shown under the input.
 * onAdminEdit(entry): admin viewing a sales person - shows the amount read-only with an
 * "Enter amount" / "Correct" button (which asks for a reason) instead of the input.
 */
export default function EntryCard({ entry, onSubmit, onAdminEdit, layout = "card", emphasis = "high", disabled = false }) {
  const [text, setText] = useState(() => rupeesInputText(entry.amount_crore));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const hasAmount = hasValue(entry.amount_crore);
  const unchanged = hasAmount && parseRupees(text) === toRupees(entry.amount_crore);

  async function save() {
    setConfirming(false);
    setSaving(true);
    setError(null);
    try {
      await onSubmit(entry, text.trim());
    } catch (err) {
      setError(errorText(err, "Could not save this entry."));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const problem = validateAmount(text);
    if (problem) {
      setError(problem);
      return;
    }
    if (entry.overdue) setConfirming(true);
    else save();
  }

  const adminEditor = onAdminEdit && (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1"><ReadOnlyAmount entry={entry} /></div>
      {entry.status !== "Not open" && (
        <Btn type="button" variant="secondary" size="lg" className="shrink-0" onClick={() => onAdminEdit(entry)} disabled={disabled}>
          {entry.entry_id ? "Correct" : "Enter amount"}
        </Btn>
      )}
    </div>
  );

  const editor = adminEditor || (entry.can_submit ? (
    <div className="flex items-start gap-2">
      <AmountInput
        className="flex-1"
        label={null}
        value={text}
        onChange={(v) => { setText(v); setError(null); }}
        error={error}
        disabled={saving || disabled}
      />
      <Btn type="submit" size="lg" className="shrink-0" disabled={saving || disabled || unchanged}>
        {saving ? "Saving…" : hasAmount ? "Update" : "Submit"}
      </Btn>
    </div>
  ) : (
    <ReadOnlyAmount entry={entry} />
  ));

  const confirm = confirming && (
    <ConfirmModal
      title="Submit after the due date?"
      confirmLabel="Submit as Late"
      variant="danger"
      onConfirm={save}
      onCancel={() => setConfirming(false)}
    >
      <p className="m-0">This is past its due date. It will be marked Late and locked after you submit.</p>
      <p className="mt-2 mb-0 font-semibold">{entry.entry_label}: {formatTypedRupees(text)}</p>
    </ConfirmModal>
  );

  if (layout === "row") {
    return (
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2 py-3 md:grid md:grid-cols-[minmax(0,1fr)_170px_minmax(0,1.5fr)] md:items-start md:gap-4">
        <div className="flex items-start justify-between gap-3 md:block">
          <div className="min-w-0">
            <p className="text-[13.5px] font-semibold text-[#111827]">{entry.entry_label}</p>
            <p className="text-[12px] text-[#6b7280]">Due {formatDate(entry.due_date)}</p>
            <SubmittedLine entry={entry} className="hidden md:block" />
          </div>
          <div className="shrink-0 md:hidden"><EntryStatusBadge entry={entry} /></div>
        </div>
        <div className="hidden md:block">
          <EntryStatusBadge entry={entry} />
          <EntryStatusNote entry={entry} className="mt-1" />
        </div>
        <EntryStatusNote entry={entry} className="md:hidden" />
        {editor}
        <SubmittedLine entry={entry} className="md:hidden" />
        {confirm}
      </form>
    );
  }

  const accent = emphasis === "high"
    ? entry.overdue ? "border-l-4! border-l-[#D64545]!" : "border-l-4! border-l-[#F5B83D]!"
    : "";

  return (
    <form onSubmit={handleSubmit} noValidate className={`ix-card flex flex-col gap-3 p-4 ${accent}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`${emphasis === "high" ? "text-[15px]" : "text-[14px]"} font-semibold text-[#111827]`}>{entry.entry_label}</p>
          <p className="mt-0.5 text-[12.5px] text-[#6b7280]">Due {formatDate(entry.due_date)}</p>
        </div>
        <div className="shrink-0"><EntryStatusBadge entry={entry} /></div>
      </div>
      <EntryStatusNote entry={entry} className="-mt-1" />
      {editor}
      <SubmittedLine entry={entry} />
      {confirm}
    </form>
  );
}
