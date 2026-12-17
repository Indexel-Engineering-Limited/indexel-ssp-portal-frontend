/** Bottom toast, same look as the Service Call Report toast; full width on a phone. */
export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const ok = toast.type === "success";
  return (
    <div className="fixed bottom-4 left-4 right-4 z-[160] sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-sm" role="status" aria-live="polite">
      <div
        className={[
          "flex items-start gap-2 rounded-lg border px-4 py-3 shadow-lg",
          ok ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]" : "border-[#fecaca] bg-[#fef2f2] text-[#ba1a1a]",
        ].join(" ")}
      >
        <span className="material-symbols-outlined text-[18px]">{ok ? "check_circle" : "error"}</span>
        <span className="text-[13px] flex-1">{toast.text}</span>
        <button type="button" onClick={onDismiss} className="opacity-60 hover:opacity-100" aria-label="Dismiss">
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>
    </div>
  );
}
