import { useState } from "react";
import { Alert, Btn, Modal, Textarea } from "../ui/ix";
import AmountPairInput from "./AmountPairInput";
import EntrySummaryBox from "./EntrySummaryBox";
import { correctBillingEntry } from "../../services/salesBillingService";
import { amountTexts, errorText, hasAmountError, rupeeMessage, toApiAmounts, validateAmounts } from "../../utils/salesBilling";

/**
 * Admin: set an entry's billing and booking directly, with a reason. The boxes start
 * with the current amounts. Without an entry_id it creates the missing entry for
 * entry.user_id / entry_type / period_start.
 */
export default function CorrectEntryModal({ entry, onClose, onDone }) {
  const [amounts, setAmounts] = useState(() => amountTexts(entry));
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const amountErrors = touched ? validateAmounts(amounts) : {};
  const reasonError = touched && !reason.trim() ? "A reason is required" : null;
  const isNew = !entry.entry_id;

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (hasAmountError(validateAmounts(amounts)) || !reason.trim()) return;
    setSaving(true);
    setError(null);
    const base = { ...toApiAmounts(amounts), reason: reason.trim() };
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
      title={isNew ? "Enter missing amounts" : "Correct amounts"}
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
        <AmountPairInput
          entryType={entry.entry_type}
          values={amounts}
          errors={amountErrors}
          onChange={(metric, v) => setAmounts((a) => ({ ...a, [metric]: v }))}
          autoFocus
        />
        <Textarea
          label="Reason"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={reasonError}
          placeholder="Why are these amounts being changed?"
          rows={3}
        />
      </form>
    </Modal>
  );
}
