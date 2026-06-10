//@ts-nocheck
import React, { useEffect, useState, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../../../hooks/use-apps";
import { assignUserPermission, getUserPermissions, revokePermission } from "../../../features/reducers/adminReducers/userSlice";
import { getAllPermissions, selectPermissions } from "../../../features/reducers/adminReducers/permissionSlice";
import { X, Shield, ShieldOff, Search, Loader2, CheckCircle2, UserCircle2, RefreshCw, Lock } from "lucide-react";
import type { User } from "../../../types/user";
import "./ManageUserPermissions.css";

interface AssignedPermission {
  permissionID: number;
  permissionName: string;
}

interface ManageUserPermissionsProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
}

/* ── Permission colour palette — amber/teal theme to distinguish from roles ── */
const PERM_COLORS = [
  { bg: "#fffbeb", text: "#92400e", border: "#fde68a" },
  { bg: "#f0f9ff", text: "#0c4a6e", border: "#bae6fd" },
  { bg: "#fdf4ff", text: "#7e22ce", border: "#e9d5ff" },
  { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0" },
  { bg: "#fff7ed", text: "#9a3412", border: "#fed7aa" },
  { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" },
  { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
  { bg: "#fef2f2", text: "#991b1b", border: "#fecaca" },
];
const getPermColor = (idx: number) => PERM_COLORS[idx % PERM_COLORS.length];

type ToastType = "success" | "error";
interface ToastState { msg: string; type: ToastType; id: number }

const ManageUserPermissions: React.FC<ManageUserPermissionsProps> = ({ user, isOpen, onClose }) => {
  const dispatch = useAppDispatch();
  const { permissions: allPermissions, loading: permsLoading } = useAppSelector(selectPermissions);

  /* ── Normalise a raw permission object from any API shape ── */
  const normalise = (p: any): AssignedPermission => ({
    permissionID: p.permissionID ?? p.permissionId ?? p.PermissionID ?? p.id ?? 0,
    permissionName: p.permissionName ?? p.PermissionName ?? p.name ?? "",
  });

  /* ── Local state ── */
  const [assignedPerms, setAssignedPerms] = useState<AssignedPermission[]>([]);
  const [loadingAssigned, setLoadingAssigned] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [assignedSearch, setAssignedSearch] = useState("");
  const [availableSearch, setAvailableSearch] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (msg: string, type: ToastType) => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  };

  /* ── Fetch assigned permissions from the API ── */
  const fetchAssigned = useCallback(async () => {
    if (!user?.userID) return;
    setLoadingAssigned(true);
    try {
      const result = await dispatch(getUserPermissions(user.userID)).unwrap();
      const normalized = Array.isArray(result) && result.length > 0
        ? result.map(normalise)
        : null; // null means "API returned nothing useful"

      if (normalized && normalized.length > 0) {
        setAssignedPerms(normalized);
      }
      // If API returns empty, leave whatever we already have displayed
    } catch (e) {
      console.error("[ManageUserPermissions] fetchAssigned error:", e);
      showToast("Failed to refresh permissions", "error");
    } finally {
      setLoadingAssigned(false);
    }
  }, [dispatch, user?.userID]);

  /* ── On open: seed from user.directPermissions immediately, then hit API ── */
  useEffect(() => {
    if (!isOpen || !user) return;

    // 1. Seed immediately so the user sees something right away
    const seed = Array.isArray(user.directPermissions)
      ? user.directPermissions.map(normalise)
      : [];
    setAssignedPerms(seed);
    setAssignedSearch("");
    setAvailableSearch("");

    // 2. Load full permissions list if not already loaded
    if (!allPermissions || allPermissions.length === 0) dispatch(getAllPermissions());

    // 3. Sync from API in the background (will override seed if different)
    fetchAssigned();
  }, [isOpen, user?.userID]);

  /* ── Check if a permission is already assigned ── */
  const isAssigned = (permID: number) =>
    assignedPerms.some((p) => p.permissionID === permID);

  /* ── Assign a permission ── */
  const handleAssign = async (permID: number) => {
    if (!user?.userID) return;
    setActionLoadingId(permID);
    try {
      await dispatch(assignUserPermission({ userId: user.userID, permissionId: permID })).unwrap();
      // Optimistic: find the permission name from allPermissions and add immediately
      const found = (Array.isArray(allPermissions) ? allPermissions : [])
        .find((p: any) => (p.permissionID ?? p.permissionId) === permID);
      const newPerm: AssignedPermission = {
        permissionID: permID,
        permissionName: found?.permissionName ?? String(permID),
      };
      setAssignedPerms((prev) =>
        prev.some((p) => p.permissionID === permID) ? prev : [...prev, newPerm]
      );
      showToast("Permission assigned successfully!", "success");
      // Background sync to stay in-sync with server
      fetchAssigned();
    } catch (e: any) {
      showToast(e?.message || "Failed to assign permission", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  /* ── Revoke a permission ── */
  const handleRevoke = async (permID: number) => {
    if (!user?.userID) return;
    setActionLoadingId(permID);
    try {
      await dispatch(revokePermission({ userId: user.userID, permissionId: permID })).unwrap();
      // Optimistic: remove immediately from the assigned list
      setAssignedPerms((prev) => prev.filter((p) => p.permissionID !== permID));
      showToast("Permission revoked successfully!", "success");
      // Background sync
      fetchAssigned();
    } catch (e: any) {
      showToast(e?.message || "Failed to revoke permission", "error");
    } finally {
      setActionLoadingId(null);
    }
  };

  /* ── Filter logic ── */
  const safeAllPerms = Array.isArray(allPermissions) ? allPermissions : [];

  const filteredAssigned = assignedPerms.filter((p) =>
    p.permissionName?.toLowerCase().includes(assignedSearch.toLowerCase())
  );

  const filteredAvailable = safeAllPerms.filter((p) =>
    p.permissionName?.toLowerCase().includes(availableSearch.toLowerCase())
  );

  if (!isOpen || !user) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="mup-backdrop" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="mup-panel">
        {/* ── Header ── */}
        <div className="mup-header">
          <div className="mup-header-left">
            <div className="mup-header-icon">
              <Lock size={20} color="white" />
            </div>
            <div>
              <h2 className="mup-title">Manage Permissions</h2>
              <p className="mup-subtitle">Assign or revoke direct permissions for this user</p>
            </div>
          </div>
          <button className="mup-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* ── User Info Strip ── */}
        <div className="mup-user-strip">
          <div className="mup-user-avatar">
            <UserCircle2 size={36} color="#d97706" />
          </div>
          <div className="mup-user-info">
            <div className="mup-user-name">
              {`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.username}
            </div>
            <div className="mup-user-meta">
              <span className="mup-user-username">@{user.username}</span>
              {user.email && <span className="mup-user-dot">·</span>}
              {user.email && <span className="mup-user-email">{user.email}</span>}
            </div>
          </div>
          <button
            className="mup-refresh-btn"
            onClick={fetchAssigned}
            disabled={loadingAssigned}
            title="Refresh permissions"
          >
            <RefreshCw size={14} className={loadingAssigned ? "mup-spin" : ""} />
          </button>
        </div>

        <div className="mup-body">
          {/* ── LEFT: Assigned Permissions ── */}
          <div className="mup-section">
            <div className="mup-section-header">
              <span className="mup-section-title">
                <Shield size={14} />
                Assigned Permissions
              </span>
              <span className="mup-count-badge mup-count-amber">
                {assignedPerms.length}
              </span>
            </div>

            {/* Search assigned */}
            <div className="mup-search-wrapper">
              <Search size={13} className="mup-search-icon" />
              <input
                type="text"
                className="mup-search-input"
                placeholder="Filter assigned…"
                value={assignedSearch}
                onChange={(e) => setAssignedSearch(e.target.value)}
              />
            </div>

            {loadingAssigned ? (
              <div className="mup-loading">
                <Loader2 size={20} className="mup-spin" />
                <span>Loading…</span>
              </div>
            ) : filteredAssigned.length === 0 ? (
              <div className="mup-empty">
                <ShieldOff size={28} strokeWidth={1.4} />
                <p>{assignedSearch ? "No matches" : "No direct permissions"}</p>
                {!assignedSearch && <span>Assign from the panel on the right</span>}
              </div>
            ) : (
              <div className="mup-assigned-list">
                {filteredAssigned.map((perm, idx) => {
                  const c = getPermColor(idx);
                  const busy = actionLoadingId === perm.permissionID;
                  return (
                    <div key={perm.permissionID} className="mup-assigned-item">
                      <span
                        className="mup-perm-pill"
                        style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
                      >
                        {perm.permissionName}
                      </span>
                      <button
                        className="mup-revoke-btn"
                        onClick={() => handleRevoke(perm.permissionID)}
                        disabled={busy}
                        title="Revoke this permission"
                      >
                        {busy ? <Loader2 size={11} className="mup-spin" /> : <X size={11} />}
                        {busy ? "Revoking…" : "Revoke"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Divider ── */}
          <div className="mup-divider" />

          {/* ── RIGHT: Available Permissions ── */}
          <div className="mup-section">
            <div className="mup-section-header">
              <span className="mup-section-title">
                <Shield size={14} />
                Available Permissions
              </span>
              <span className="mup-count-badge mup-count-gray">
                {filteredAvailable.length}
              </span>
            </div>

            {/* Search available */}
            <div className="mup-search-wrapper">
              <Search size={13} className="mup-search-icon" />
              <input
                type="text"
                className="mup-search-input"
                placeholder="Search permissions…"
                value={availableSearch}
                onChange={(e) => setAvailableSearch(e.target.value)}
              />
            </div>

            {permsLoading?.getAllPermissions ? (
              <div className="mup-loading">
                <Loader2 size={20} className="mup-spin" />
                <span>Loading permissions…</span>
              </div>
            ) : filteredAvailable.length === 0 ? (
              <div className="mup-empty">
                <Search size={24} strokeWidth={1.4} />
                <p>No permissions found</p>
              </div>
            ) : (
              <div className="mup-available-list">
                {filteredAvailable.map((perm, idx) => {
                  const assigned = isAssigned(perm.permissionID);
                  const busy = actionLoadingId === perm.permissionID;
                  return (
                    <div
                      key={perm.permissionID}
                      className={`mup-available-item ${assigned ? "mup-item-assigned" : ""}`}
                    >
                      <div className="mup-available-name">{perm.permissionName}</div>
                      <div className="mup-available-action">
                        {assigned ? (
                          <span className="mup-assigned-badge">
                            <CheckCircle2 size={11} />
                            Assigned
                          </span>
                        ) : (
                          <button
                            className="mup-assign-btn"
                            onClick={() => handleAssign(perm.permissionID)}
                            disabled={busy}
                          >
                            {busy ? <Loader2 size={11} className="mup-spin" /> : "+"}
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
        <div className="mup-footer">
          <span className="mup-footer-tip">
            These are direct permissions. Role-based permissions are managed via Manage Roles.
          </span>
          <button className="mup-done-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className={`mup-toast mup-toast-${toast.type}`} key={toast.id}>
          {toast.type === "success" ? <CheckCircle2 size={16} /> : <X size={16} />}
          {toast.msg}
        </div>
      )}
    </>
  );
};

export default ManageUserPermissions;
