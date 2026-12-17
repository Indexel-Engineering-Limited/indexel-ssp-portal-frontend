import CorrectEntryModal from "./CorrectEntryModal";
import EntryHistoryModal from "./EntryHistoryModal";
import UnlockEntryModal from "./UnlockEntryModal";

/**
 * The admin modal for one action. action = { type: "unlock" | "correct" | "history", entry }.
 * onDone(message) runs after a successful unlock or correction.
 */
export default function EntryActionModals({ action, todayIst, onClose, onDone }) {
  if (!action) return null;
  const { type, entry } = action;
  if (type === "unlock") return <UnlockEntryModal entry={entry} todayIst={todayIst} onClose={onClose} onDone={onDone} />;
  if (type === "correct") return <CorrectEntryModal entry={entry} onClose={onClose} onDone={onDone} />;
  if (type === "history") return <EntryHistoryModal entry={entry} onClose={onClose} />;
  return null;
}
