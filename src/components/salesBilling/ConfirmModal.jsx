import { Btn, Modal } from "../ui/ix";

/** Small yes/no dialog. `children` is the message. */
export default function ConfirmModal({ title, children, confirmLabel = "Confirm", variant = "primary", busy = false, onConfirm, onCancel }) {
  return (
    <Modal
      title={title}
      onClose={busy ? undefined : onCancel}
      maxWidth={440}
      footer={
        <>
          <Btn variant="secondary" type="button" onClick={onCancel} disabled={busy}>Cancel</Btn>
          <Btn variant={variant} type="button" onClick={onConfirm} disabled={busy}>
            {busy ? "Please wait…" : confirmLabel}
          </Btn>
        </>
      }
    >
      <div className="text-[13.5px] leading-relaxed text-[#374151]">{children}</div>
    </Modal>
  );
}
