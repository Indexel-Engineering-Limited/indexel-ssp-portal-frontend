import { useState } from "react";
import { Alert, Btn, Modal, Textarea } from "../ui/ix";
import AmountInput from "./AmountInput";
import EntrySummaryBox from "./EntrySummaryBox";
import { correctBillingEntry } from "../../services/salesBillingService";
import { errorText, rupeeMessage, toApiAmount, validateAmount } from "../../utils/salesBilling";

/**
 * Admin: set an entry's amount directly, with a reason. Without an entry_id it
 * creates the missing entry for entry.user_id / entry_type / period_start.
 */
export default function CorrectEntryModal({ entry, onClose, onDone }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const amountError = touched ? validateAmount(amount) : null;
  const reasonError = touched && !reason.trim() ? "A reason is required" : null;
  const isNew = !entry.entry_id;

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (validateAmount(amount) || !reason.trim()) return;
    setSaving(true);
    setError(null);
    const base = { amount_crore: toApiAmount(amount), reason: reason.trim() };
    const payload = isNew
      ? { ...base, user_id: entry.user_id, entry_type: entry.entry_type, period_start: entry.period_start }
      : { ...base, entry_id: entry.entry_id };
    try {
      const { message } = await correctBillingEntry(payload);
      onDone(rupeeMessage(message) || `${entry.entry_label} saved`);
    } catch (err) {
      setError(errorText(err, "Could not save the correction."));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isNew ? "Enter missing amount" : "Correct amount"}
      onClose={saving ? undefined : onClose}
      footer={
        <>
          <Btn variant="secondary" type="button" onClick={onClose} disabled={saving}>Cancel</Btn>
          <Btn type="submit" form="sb-correct-form" disabled={saving}>{saving ? "Saving…" : isNew ? "Save entry" : "Save correction"}</Btn>
        </>
      }
    >
      <form id="sb-correct-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <EntrySummaryBox entry={entry} />
        {error && <Alert type="error">{error}</Alert>}
        <AmountInput label="New amount" value={amount} onChange={setAmount} error={amountError} autoFocus />
        <Textarea
          label="Reason"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={reasonError}
          placeholder="Why is this amount being changed?"
          rows={3}
        />
      </form>
    </Modal>
  );
}
