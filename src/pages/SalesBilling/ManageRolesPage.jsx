import { useMemo, useState } from "react";
import { UserPlus } from "lucide-react";
import { Alert, Btn, EmptyState, LoadingState, SectionHeader } from "../../components/ui/ix";
import SearchableSelect from "../../components/ui/SearchableSelect";
import ConfirmModal from "../../components/salesBilling/ConfirmModal";
import useLoader from "../../hooks/useLoader";
import { isAdmin } from "../../services/authService";
import { getBillingRoles, grantBillingRole, setBillingRoleActive } from "../../services/salesBillingService";
import { ROLE_LABELS, errorText, formatIstDate } from "../../utils/salesBilling";
import { useSalesBilling } from "./salesBillingContext";

const ROLE_CLASS = { sales_person: "ix-badge-blue", viewer: "ix-badge-teal", admin: "ix-badge-violet" };
const LOGIN_AGAIN = "The user must log in again to see Sales Billing in the menu.";

function RoleChip({ role, canManage, onToggle }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-[#E5E7EB] px-1.5 py-1">
      <span className={`ix-badge ${role.is_active ? ROLE_CLASS[role.role] ?? "ix-badge-blue" : "ix-badge-gray"}`}>{ROLE_LABELS[role.role] ?? role.role}</span>
      {!role.is_active && <span className="text-[11px] text-[#6b7280]">Deactivated {formatIstDate(role.deactivated_at)}</span>}
      {canManage && (
        <button type="button" onClick={onToggle} className="px-1 text-[11.5px] font-semibold text-[#2d55a0] hover:underline">
          {role.is_active ? "Deactivate" : "Reactivate"}
        </button>
      )}
    </span>
  );
}

export default function ManageRolesPage() {
  const { access, showToast, reloadAccess } = useSalesBilling();
  // Only an SSP Admin can grant or change the Sales Billing Admin role (the server enforces this too)
  const sspAdmin = isAdmin();
  const canManageRole = (role) => role !== "admin" || sspAdmin;

  const { data: users, error, loading, reload } = useLoader(getBillingRoles);
  const [search, setSearch] = useState("");
  const [onlyWithRoles, setOnlyWithRoles] = useState(false);
  const [grantUser, setGrantUser] = useState("");
  const [grantRole, setGrantRole] = useState("sales_person");
  const [granting, setGranting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [confirm, setConfirm] = useState(null); // { user, role }
  const [toggling, setToggling] = useState(false);

  const userOptions = useMemo(
    () => (users ?? []).map((u) => ({ value: String(u.user_id), label: u.name || u.user_name, sub: [u.user_name, u.email_id].filter(Boolean).join(" · ") })),
    [users],
  );

  const visibleUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (onlyWithRoles && !u.is_default_admin && !u.billing_roles?.length) return false;
      if (!q) return true;
      return [u.name, u.user_name, u.email_id].some((v) => String(v ?? "").toLowerCase().includes(q));
    });
  }, [users, search, onlyWithRoles]);

  async function handleGrant(e) {
    e.preventDefault();
    if (!grantUser || !canManageRole(grantRole)) return;
    const userId = Number(grantUser);
    const user = users?.find((u) => u.user_id === userId);
    setGranting(true);
    try {
      const { message } = await grantBillingRole({ user_id: userId, role: grantRole });
      showToast("success", message || "Role granted");
      setNotice(`${ROLE_LABELS[grantRole]} role granted to ${user?.name ?? "the user"}. ${LOGIN_AGAIN}`);
      setGrantUser("");
      reload();
      if (userId === access.user_id) reloadAccess();
    } catch (err) {
      showToast("error", errorText(err, "Could not grant the role."));
    } finally {
      setGranting(false);
    }
  }

  async function handleToggle() {
    const { user, role } = confirm;
    const activate = !role.is_active;
    setToggling(true);
    try {
      const { message } = await setBillingRoleActive(role.id, activate);
      showToast("success", activate ? `${message || "Role activated"}. ${LOGIN_AGAIN}` : message || "Role deactivated");
      setConfirm(null);
      reload();
      if (user.user_id === access.user_id) reloadAccess();
    } catch (err) {
      showToast("error", errorText(err, "Could not change the role."));
      setConfirm(null);
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <section className="ix-card">
        <SectionHeader title="Grant role" />
        <form onSubmit={handleGrant} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:p-5">
          <div className="min-w-0 flex-1">
            <span className="ix-label">User</span>
            <SearchableSelect options={userOptions} value={grantUser} onChange={setGrantUser} placeholder="Search users…" loading={loading && !users} />
          </div>
          <div className="w-full sm:w-48">
            <label className="ix-label" htmlFor="sb-grant-role">Role</label>
            <select id="sb-grant-role" value={grantRole} onChange={(e) => setGrantRole(e.target.value)} className="ix-input ix-select">
              <option value="sales_person">Sales person</option>
              <option value="viewer">Viewer</option>
              {sspAdmin && <option value="admin">Admin</option>}
            </select>
          </div>
          <Btn type="submit" disabled={!grantUser || granting} className="w-full sm:w-auto">
            <UserPlus size={15} /> {granting ? "Granting…" : "Grant role"}
          </Btn>
        </form>
        <p className="m-0 border-t border-[#EEF0F3] px-4 py-2.5 text-[12px] text-[#6b7280] sm:px-5">
          Sales person: enters their own billing. Viewer: sees everyone, read only. Admin: unlocks and corrects entries and manages roles
          {sspAdmin ? "." : " (only an SSP Admin can grant it)."} SSP Admins are Sales Billing Admins automatically.
        </p>
      </section>

      {notice && <Alert type="info" onDismiss={() => setNotice(null)}>{notice}</Alert>}

      <section className="ix-card overflow-hidden">
        <SectionHeader title="Users and roles" />
        <div className="flex flex-col gap-2 border-b border-[#E5E7EB] px-4 py-3 sm:flex-row sm:items-center sm:px-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, username or email…"
            className="ix-input sm:max-w-xs!"
            aria-label="Search users"
          />
          <label className="inline-flex items-center gap-2 text-[12.5px] text-[#374151]">
            <input type="checkbox" checked={onlyWithRoles} onChange={(e) => setOnlyWithRoles(e.target.checked)} />
            Only users with a Sales Billing role
          </label>
        </div>

        {!users ? (
          error ? (
            <div className="p-4">
              <Alert type="error">
                {errorText(error, "Could not load users.")}{" "}
                <button type="button" onClick={reload} className="font-semibold underline">Retry</button>
              </Alert>
            </div>
          ) : <LoadingState text="Loading users…" />
        ) : visibleUsers.length === 0 ? (
          <EmptyState icon="person_search" title="No users match" />
        ) : (
          <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-60" : ""}`}>
            <table className="min-w-[720px]">
              <thead>
                <tr>
                  <th className="text-left">User</th>
                  <th className="text-left">SSP role</th>
                  <th className="text-left">Sales Billing roles</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((u) => (
                  <tr key={u.user_id}>
                    <td>
                      <p className="m-0 font-medium">{u.name || u.user_name}</p>
                      <p className="m-0 text-[11.5px] text-[#6b7280]">{[u.user_name, u.email_id].filter(Boolean).join(" · ")}</p>
                    </td>
                    <td className="whitespace-nowrap">{u.ssp_role || "—"}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {u.is_default_admin && <span className="ix-badge ix-badge-violet" title="SSP Admins are Sales Billing Admins automatically">Admin (SSP)</span>}
                        {(u.billing_roles ?? []).map((r) => (
                          <RoleChip key={r.id} role={r} canManage={canManageRole(r.role)} onToggle={() => setConfirm({ user: u, role: r })} />
                        ))}
                        {!u.is_default_admin && !u.billing_roles?.length && <span className="text-[12px] text-[#6b7280]">No role</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {confirm && (
        <ConfirmModal
          title={`${confirm.role.is_active ? "Deactivate" : "Reactivate"} ${ROLE_LABELS[confirm.role.role] ?? confirm.role.role} role?`}
          confirmLabel={confirm.role.is_active ? "Deactivate" : "Reactivate"}
          variant={confirm.role.is_active ? "danger" : "primary"}
          busy={toggling}
          onConfirm={handleToggle}
          onCancel={() => setConfirm(null)}
        >
          <p className="m-0">
            {confirm.role.is_active ? "Deactivate" : "Reactivate"} the {ROLE_LABELS[confirm.role.role] ?? confirm.role.role} role for{" "}
            <strong>{confirm.user.name || confirm.user.user_name}</strong>?
          </p>
          {confirm.role.role === "sales_person" && confirm.role.is_active && (
            <p className="mt-2 mb-0">Their entries are kept; they will no longer be asked for new entries.</p>
          )}
          {confirm.role.role === "sales_person" && !confirm.role.is_active && (
            <p className="mt-2 mb-0">They will be asked for new entries again.</p>
          )}
        </ConfirmModal>
      )}
    </div>
  );
}
