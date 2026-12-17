import { useState } from "react";
import { Alert, Btn, Modal, Select, Textarea } from "../ui/ix";
import AmountInput from "./AmountInput";
import { correctBillingEntry } from "../../services/salesBillingService";
import { ENTRY_TYPES, errorText, periodLabel, rupeeMessage, toApiAmount, validateAmount } from "../../utils/salesBilling";

/**
 * Admin: create an entry the sales person never submitted.
 * slots: the FY's entry slots without an entry_id (from entrySlotsForRow).
 */
export default function AddMissingEntryModal({ userId, salesPersonName, fyLabel, slots, onClose, onDone }) {
  const types = ENTRY_TYPES.filter((t) => slots.some((s) => s.entry_type === t.value));
  const firstPeriod = (type) => slots.find((s) => s.entry_type === type)?.period_start ?? "";

  const [entryType, setEntryType] = useState(() => types[0]?.value ?? "");
  const [periodStart, setPeriodStart] = useState(() => firstPeriod(types[0]?.value));
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const periods = slots.filter((s) => s.entry_type === entryType);
  const amountError = touched ? validateAmount(amount) : null;
  const reasonError = touched && !reason.trim() ? "A reason is required" : null;

  function changeType(value) {
    setEntryType(value);
    setPeriodStart(firstPeriod(value));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (!entryType || !periodStart || validateAmount(amount) || !reason.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const { message } = await correctBillingEntry({
        user_id: userId,
        entry_type: entryType,
        period_start: periodStart,
        amount_crore: toApiAmount(amount),
        reason: reason.trim(),
      });
      onDone(rupeeMessage(message) || "Entry saved");
    } catch (err) {
      setError(errorText(err, "Could not add the entry."));
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Add missing entry"
      onClose={saving ? undefined : onClose}
      footer={
        <>
          <Btn variant="secondary" type="button" onClick={onClose} disabled={saving}>Cancel</Btn>
          <Btn type="submit" form="sb-add-form" disabled={saving || !types.length}>{saving ? "Saving…" : "Add entry"}</Btn>
        </>
      }
    >
      {!types.length ? (
        <Alert type="info">Every entry for FY {fyLabel} already exists. Use “Correct amount” to change one.</Alert>
      ) : (
        <form id="sb-add-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <p className="m-0 text-[13px] text-[#374151]">
            For <strong>{salesPersonName}</strong>, FY {fyLabel}. The amount, your name, the time and the reason are kept in the history.
          </p>
          {error && <Alert type="error">{error}</Alert>}
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="min-w-0 flex-1">
              <Select label="Entry type" required value={entryType} onChange={(e) => changeType(e.target.value)}>
                {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select>
            </div>
            <div className="min-w-0 flex-1">
              <Select label="Period" required value={periodStart} onChange={(e) => setPeriodStart(e.target.value)}>
                {periods.map((s) => (
                  <option key={s.period_start} value={s.period_start}>
                    {periodLabel(s.entry_type, s.period_start)}{s.status ? ` · ${s.status}` : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <AmountInput label="Amount" value={amount} onChange={setAmount} error={amountError} />
          <Textarea
            label="Reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={reasonError}
            placeholder="e.g. Sales person was on leave; figure confirmed by accounts"
            rows={3}
          />
        </form>
      )}
    </Modal>
  );
}
