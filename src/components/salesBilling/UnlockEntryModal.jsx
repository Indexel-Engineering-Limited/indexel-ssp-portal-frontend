import { useState } from "react";
import { Alert, Btn, Input, Modal, Textarea } from "../ui/ix";
import EntrySummaryBox from "./EntrySummaryBox";
import { unlockBillingEntry } from "../../services/salesBillingService";
import { addDays, errorText } from "../../utils/salesBilling";

/** Admin: let the sales person change a Locked or Late entry until a chosen day. */
export default function UnlockEntryModal({ entry, todayIst, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [until, setUntil] = useState(() => (todayIst ? addDays(todayIst, 1) : ""));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const reasonError = touched && !reason.trim() ? "A reason is required" : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (!reason.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const { message } = await unlockBillingEntry(entry.entry_id, { reason: reason.trim(), until: until || undefined });
      onDone(message || `${entry.entry_label} unlocked`);
    } catch (err) {
      setError(errorText(err, "Could not unlock this entry."));
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Unlock entry"
      onClose={saving ? undefined : onClose}
      footer={
        <>
          <Btn variant="secondary" type="button" onClick={onClose} disabled={saving}>Cancel</Btn>
          <Btn type="submit" form="sb-unlock-form" disabled={saving}>{saving ? "Unlocking…" : "Unlock"}</Btn>
        </>
      }
    >
      <form id="sb-unlock-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <EntrySummaryBox entry={entry} />
        {error && <Alert type="error">{error}</Alert>}
        <Textarea
          label="Reason"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          error={reasonError}
          placeholder="e.g. Invoice posted late"
          rows={3}
          autoFocus
        />
        <div>
          <Input
            label="Unlock until"
            type="date"
            value={until}
            min={todayIst || undefined}
            onChange={(e) => setUntil(e.target.value)}
          />
          <p className="mt-1 text-[11.5px] text-[#6b7280]">The sales person can change the entry until 11:59 PM IST on this day.</p>
        </div>
      </form>
    </Modal>
  );
}
