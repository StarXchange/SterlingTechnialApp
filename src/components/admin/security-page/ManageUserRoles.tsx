//@ts-nocheck
import React, { useEffect, useState, useCallback } from "react";
import ReactDOM from "react-dom";
import { useAppDispatch, useAppSelector } from "../../../hooks/use-apps";
import { assignRole, getUserRoles, revokeRole } from "../../../features/reducers/adminReducers/userSlice";
import { getAllRoles, selectRoles } from "../../../features/reducers/adminReducers/roleSlice";
import { X, ShieldCheck, ShieldOff, Search, Loader2, CheckCircle2, UserCircle2, RefreshCw } from "lucide-react";
import type { User } from "../../../types/user";
import "./ManageUserRoles.css";

interface AssignedRole {
  roleID: number;
  roleName: string;
  roleDescription?: string;
}

interface ManageUserRolesProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
}

/* ── Role colour palette (same as table) ── */
const ROLE_COLORS = [
  { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
  { bg: "#fdf4ff", text: "#7e22ce", border: "#e9d5ff" },
  { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0" },
  { bg: "#fff7ed", text: "#9a3412", border: "#fed7aa" },
  { bg: "#fef2f2", text: "#991b1b", border: "#fecaca" },
  { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" },
  { bg: "#fffbeb", text: "#92400e", border: "#fde68a" },
  { bg: "#f0f9ff", text: "#0c4a6e", border: "#bae6fd" },
];
const getRoleColor = (idx: number) => ROLE_COLORS[idx % ROLE_COLORS.length];

type ToastType = "success" | "error";
interface ToastState { msg: string; type: ToastType; id: number }

const ManageUserRoles: React.FC<ManageUserRolesProps> = ({ user, isOpen, onClose }) => {
  const dispatch = useAppDispatch();
  const { roles: allRoles, loading: rolesLoading } = useAppSelector(selectRoles);

  /* ── Local state ── */
  const [assignedRoles, setAssignedRoles] = useState<AssignedRole[]>([]);
  const [loadingAssigned, setLoadingAssigned] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [roleSearch, setRoleSearch] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (msg: string, type: ToastType) => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  };

  /* ── Fetch assigned roles for this user ── */
  const fetchAssigned = useCallback(async () => {
    if (!user?.userID) return;
    setLoadingAssigned(true);
    try {
      const result = await dispatch(getUserRoles(user.userID)).unwrap();
      setAssignedRoles(Array.isArray(result) ? result : []);
    } catch {
      showToast("Failed to load user's current roles", "error");
    } finally {
      setLoadingAssigned(false);
    }
  }, [dispatch, user?.userID]);

  /* ── Fetch all roles if not already loaded ── */
  useEffect(() => {
    if (isOpen) {
      if (!allRoles || allRoles.length === 0) dispatch(getAllRoles());
      fetchAssigned();
      setRoleSearch("");
    }
  }, [isOpen, user?.userID]);

  /* ── Check if a role is already assigned ── */
  const isAssigned = (roleID: number) =>
    assignedRoles.some((r) => r.roleID === roleID);

  /* ── Assign a role ── */
  const handleAssign = async (roleID: number) => {
    if (!user?.userID) return;
    setActionLoadingId(roleID);
    try {
      await dispatch(assignRole({ userId: user.userID, roleId: roleID })).unwrap();
      showToast("Role assigned successfully!", "success");
      await fetchAssigned();
    } catch (e: any) {
      showToast(e?.message || "Failed to assign role", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  /* ── Revoke a role ── */
  const handleRevoke = async (roleID: number) => {
    if (!user?.userID) return;
    setActionLoadingId(roleID);
    try {
      await dispatch(revokeRole({ userId: user.userID, roleId: roleID })).unwrap();
      showToast("Role revoked successfully!", "success");
      await fetchAssigned();
    } catch (e: any) {
      showToast(e?.message || "Failed to revoke role", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  /* ── Filter available roles by search ── */
  const safeAllRoles = Array.isArray(allRoles) ? allRoles : allRoles?.data ?? [];
  const filteredAvailable = safeAllRoles.filter((r) =>
    r.roleName?.toLowerCase().includes(roleSearch.toLowerCase())
  );

  if (!isOpen || !user) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="mur-backdrop" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="mur-panel">
        {/* ── Panel Header ── */}
        <div className="mur-header">
          <div className="mur-header-left">
            <div className="mur-header-icon">
              <ShieldCheck size={20} color="white" />
            </div>
            <div>
              <h2 className="mur-title">Manage Roles</h2>
              <p className="mur-subtitle">Assign or revoke roles for this user</p>
            </div>
          </div>
          <button className="mur-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* ── User Info Strip ── */}
        <div className="mur-user-strip">
          <div className="mur-user-avatar">
            <UserCircle2 size={36} color="#4f46e5" />
          </div>
          <div className="mur-user-info">
            <div className="mur-user-name">
              {`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.username}
            </div>
            <div className="mur-user-meta">
              <span className="mur-user-username">@{user.username}</span>
              {user.email && <span className="mur-user-dot">·</span>}
              {user.email && <span className="mur-user-email">{user.email}</span>}
            </div>
          </div>
          <button
            className="mur-refresh-btn"
            onClick={fetchAssigned}
            disabled={loadingAssigned}
            title="Refresh roles"
          >
            <RefreshCw size={14} className={loadingAssigned ? "mur-spin" : ""} />
          </button>
        </div>

        <div className="mur-body">
          {/* ── LEFT: Currently Assigned Roles ── */}
          <div className="mur-section">
            <div className="mur-section-header">
              <span className="mur-section-title">
                <ShieldCheck size={14} />
                Assigned Roles
              </span>
              <span className="mur-count-badge mur-count-blue">
                {assignedRoles.length}
              </span>
            </div>

            {loadingAssigned ? (
              <div className="mur-loading">
                <Loader2 size={20} className="mur-spin" />
                <span>Loading…</span>
              </div>
            ) : assignedRoles.length === 0 ? (
              <div className="mur-empty">
                <ShieldOff size={28} strokeWidth={1.4} />
                <p>No roles assigned yet</p>
                <span>Assign roles from the panel on the right</span>
              </div>
            ) : (
              <div className="mur-assigned-list">
                {assignedRoles.map((role, idx) => {
                  const c = getRoleColor(idx);
                  const busy = actionLoadingId === role.roleID;
                  return (
                    <div key={role.roleID} className="mur-assigned-item">
                      <div className="mur-assigned-info">
                        <span
                          className="mur-role-pill"
                          style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
                        >
                          {role.roleName}
                        </span>
                        {role.roleDescription && (
                          <span className="mur-role-desc">{role.roleDescription}</span>
                        )}
                      </div>
                      <button
                        className="mur-revoke-btn"
                        onClick={() => handleRevoke(role.roleID)}
                        disabled={busy}
                        title="Revoke this role"
                      >
                        {busy ? (
                          <Loader2 size={12} className="mur-spin" />
                        ) : (
                          <X size={12} />
                        )}
                        {busy ? "Revoking…" : "Revoke"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Divider ── */}
          <div className="mur-divider" />

          {/* ── RIGHT: Available Roles to Assign ── */}
          <div className="mur-section">
            <div className="mur-section-header">
              <span className="mur-section-title">
                <ShieldCheck size={14} />
                Available Roles
              </span>
              <span className="mur-count-badge mur-count-gray">
                {filteredAvailable.length}
              </span>
            </div>

            {/* Search */}
            <div className="mur-search-wrapper">
              <Search size={14} className="mur-search-icon" />
              <input
                type="text"
                className="mur-search-input"
                placeholder="Search roles…"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
              />
            </div>

            {rolesLoading?.getAllRoles ? (
              <div className="mur-loading">
                <Loader2 size={20} className="mur-spin" />
                <span>Loading roles…</span>
              </div>
            ) : filteredAvailable.length === 0 ? (
              <div className="mur-empty">
                <Search size={24} strokeWidth={1.4} />
                <p>No roles found</p>
              </div>
            ) : (
              <div className="mur-available-list">
                {filteredAvailable.map((role, idx) => {
                  const assigned = isAssigned(role.roleID);
                  const busy = actionLoadingId === role.roleID;
                  const c = getRoleColor(idx);
                  return (
                    <div
                      key={role.roleID}
                      className={`mur-available-item ${assigned ? "mur-item-assigned" : ""}`}
                    >
                      <div className="mur-available-info">
                        <div className="mur-available-name">{role.roleName}</div>
                        {role.roleDescription && (
                          <div className="mur-available-desc">{role.roleDescription}</div>
                        )}
                      </div>
                      <div className="mur-available-action">
                        {assigned ? (
                          <span className="mur-assigned-badge">
                            <CheckCircle2 size={12} />
                            Assigned
                          </span>
                        ) : (
                          <button
                            className="mur-assign-btn"
                            onClick={() => handleAssign(role.roleID)}
                            disabled={busy || assigned}
                          >
                            {busy ? (
                              <Loader2 size={12} className="mur-spin" />
                            ) : (
                              "+"
                            )}
                            {busy ? "Assigning…" : "Assign"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="mur-footer">
          <span className="mur-footer-tip">
            Changes take effect immediately. Refresh the users table to see updated roles.
          </span>
          <button className="mur-done-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className={`mur-toast mur-toast-${toast.type}`} key={toast.id}>
          {toast.type === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <X size={16} />
          )}
          {toast.msg}
        </div>
      )}
    </>
  );
};

export default ManageUserRoles;
