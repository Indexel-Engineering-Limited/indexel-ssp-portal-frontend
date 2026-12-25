import { useEffect, useRef } from "react";
import { History, LockOpen, Pencil } from "lucide-react";
import EntryStatusBadge from "./EntryStatusBadge";
import { isUnlockable } from "../../utils/salesBilling";

const MENU_WIDTH = 232; // keep in step with popoverPosition()'s default width

function Item({ icon: Icon, children, onClick }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px] text-[#111827] hover:bg-[#EDF3FC]"
    >
      <Icon size={15} strokeWidth={2} className="text-[#285598]" />
      {children}
    </button>
  );
}

/**
 * Small admin menu for one entry: Unlock (Locked / Late), Correct amounts, View history.
 * menu = { entry, position } where position comes from popoverPosition() in utils/salesBilling.
 */
export default function EntryActionMenu({ menu, onClose, onUnlock, onCorrect, onHistory }) {
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    window.addEventListener("scroll", onClose, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  const { entry, position } = menu;
  const pick = (fn) => () => { onClose(); fn(entry); };

  return (
    <div
      ref={ref}
      role="menu"
      className="ix-popover fixed z-[130] py-1"
      style={{ ...position, width: MENU_WIDTH }}
    >
      <div className="border-b border-[#EEF0F3] px-3 pb-2 pt-1.5">
        <p className="m-0 truncate text-[12.5px] font-semibold text-[#111827]">{entry.entry_label}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="min-w-0 truncate text-[11.5px] text-[#6b7280]">{entry.sales_person_name}</span>
          <EntryStatusBadge entry={entry} />
        </div>
      </div>
      {entry.entry_id && isUnlockable(entry.status) && <Item icon={LockOpen} onClick={pick(onUnlock)}>Unlock</Item>}
      <Item icon={Pencil} onClick={pick(onCorrect)}>{entry.entry_id ? "Correct amounts" : "Enter missing amounts"}</Item>
      {entry.entry_id && <Item icon={History} onClick={pick(onHistory)}>View history</Item>}
    </div>
  );
}
