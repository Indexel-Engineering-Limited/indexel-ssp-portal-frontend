import { useState } from "react";
import { Lock } from "lucide-react";
import { Btn } from "../ui/ix";
import AmountPairInput from "./AmountPairInput";
import ConfirmModal from "./ConfirmModal";
import EntryStatusBadge, { EntryStatusNote } from "./EntryStatusBadge";
import {
  METRICS, amountLabel, amountTexts, errorText, formatDate, formatDateTime, formatInr, formatTypedRupees,
  hasAmountError, sameAmounts, showsLock, validateAmounts,
} from "../../utils/salesBilling";

const NO_ERRORS = { billing: null, booking: null };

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

/** Both amounts of an entry, read-only. */
function ReadOnlyAmount({ entry }) {
  return (
    <div className="min-w-0 rounded-lg bg-[#F7F8FA] px-3 py-2">
      {METRICS.map((m) => (
        <div key={m.key} className="flex items-center justify-between gap-3 py-0.5">
          <span className="text-[12px] text-[#6b7280]">{amountLabel(entry.entry_type, m.key)}</span>
          <span className="flex items-center gap-1.5 text-[15px] font-semibold tabular-nums text-[#111827]">
            {showsLock(entry) && <Lock size={13} strokeWidth={2.2} className="text-[#6b7280]" aria-label="Locked" />}
            {formatInr(entry[`${m.key}_crore`])}
          </span>
        </div>
      ))}
      <p className="m-0 text-right text-[11px] text-[#6b7280]">Without GST</p>
    </div>
  );
}

/**
 * One entry slot with its status and, when the server says `can_submit`, billing and
 * booking amount inputs and a Submit button. layout="card" for Due now / early
 * submission, "row" for the FY list.
 * onSubmit(entry, { billing, booking }) gets the typed texts and must return a promise;
 * a rejection is shown under the inputs.
 * onAdminEdit(entry): admin viewing a sales person - shows the amounts read-only with an
 * "Enter amounts" / "Correct" button (which asks for a reason) instead of the inputs.
 */
export default function EntryCard({ entry, onSubmit, onAdminEdit, layout = "card", emphasis = "high", disabled = false }) {
  const [texts, setTexts] = useState(() => amountTexts(entry));
  const [errors, setErrors] = useState(NO_ERRORS);
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const saved = Boolean(entry.entry_id);
  const unchanged = saved && sameAmounts(texts, entry);

  function change(metric, value) {
    setTexts((t) => ({ ...t, [metric]: value }));
    setErrors((e) => ({ ...e, [metric]: null }));
    setServerError(null);
  }

  async function save() {
    setConfirming(false);
    setSaving(true);
    setServerError(null);
    try {
      await onSubmit(entry, { billing: texts.billing.trim(), booking: texts.booking.trim() });
    } catch (err) {
      setServerError(errorText(err, "Could not save this entry."));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const problems = validateAmounts(texts);
    if (hasAmountError(problems)) {
      setErrors(problems);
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
          {entry.entry_id ? "Correct" : "Enter amounts"}
        </Btn>
      )}
    </div>
  );

  const editor = adminEditor || (entry.can_submit ? (
    <div className="flex min-w-0 flex-col gap-2">
      <AmountPairInput
        entryType={entry.entry_type}
        values={texts}
        errors={errors}
        onChange={change}
        disabled={saving || disabled}
        side={layout === "row"}
      />
      {serverError && <p className="ix-field-error m-0" role="alert">{serverError}</p>}
      <Btn type="submit" size="lg" className="w-full sm:w-auto sm:self-end" disabled={saving || disabled || unchanged}>
        {saving ? "Saving…" : saved ? "Update" : "Submit"}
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
      <p className="mt-2 mb-0 font-semibold">{entry.entry_label}</p>
      <ul className="m-0 mt-1 list-none p-0">
        {METRICS.map((m) => (
          <li key={m.key}>{amountLabel(entry.entry_type, m.key)}: <strong className="tabular-nums">{formatTypedRupees(texts[m.key])}</strong></li>
        ))}
      </ul>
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
