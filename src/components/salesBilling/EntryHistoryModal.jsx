import { useCallback } from "react";
import { Alert, Btn, LoadingState, Modal } from "../ui/ix";
import HistoryTable from "./HistoryTable";
import useLoader from "../../hooks/useLoader";
import { getBillingHistory } from "../../services/salesBillingService";
import { errorText } from "../../utils/salesBilling";

/** Admin: history of one entry (/admin/history?entry_id=). */
export default function EntryHistoryModal({ entry, onClose }) {
  const load = useCallback(() => getBillingHistory({ entry_id: entry.entry_id }), [entry.entry_id]);
  const { data, error, reload } = useLoader(load);

  return (
    <Modal
      title={`History · ${entry.entry_label}${entry.sales_person_name ? ` · ${entry.sales_person_name}` : ""}`}
      onClose={onClose}
      maxWidth={960}
      footer={<Btn variant="secondary" type="button" onClick={onClose}>Close</Btn>}
    >
      {error ? (
        <Alert type="error">
          {errorText(error, "Could not load the history.")}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">Retry</button>
        </Alert>
      ) : data === undefined ? (
        <LoadingState text="Loading history…" />
      ) : (
        <div className="-mx-5 -my-5">
          <HistoryTable rows={data} empty="No unlocks or corrections for this entry yet." />
        </div>
      )}
    </Modal>
  );
}
