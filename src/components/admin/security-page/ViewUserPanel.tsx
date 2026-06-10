//@ts-nocheck
import React, { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../../hooks/use-apps";
import { getUserById, selectUsers } from "../../../features/reducers/adminReducers/userSlice";
import {
  X,
  UserCircle2,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Lock,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import type { User } from "../../../types/user";
import "./ViewUserPanel.css";

interface ViewUserPanelProps {
  userId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

/* ── Role colour palette ── */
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

const PERM_COLORS = [
  { bg: "#fffbeb", text: "#92400e", border: "#fde68a" },
  { bg: "#f0f9ff", text: "#0c4a6e", border: "#bae6fd" },
  { bg: "#fdf4ff", text: "#7e22ce", border: "#e9d5ff" },
  { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0" },
  { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
  { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" },
];
const getPermColor = (idx: number) => PERM_COLORS[idx % PERM_COLORS.length];

const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) => (
  <div className="vup-info-row">
    <span className="vup-info-icon">{icon}</span>
    <div className="vup-info-content">
      <span className="vup-info-label">{label}</span>
      <span className="vup-info-value">{value || <span className="vup-info-empty">—</span>}</span>
    </div>
  </div>
);

const ViewUserPanel: React.FC<ViewUserPanelProps> = ({ userId, isOpen, onClose }) => {
  const dispatch = useAppDispatch();
  const { loading } = useAppSelector(selectUsers);
  const [userDetail, setUserDetail] = useState<User | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !userId) {
      setUserDetail(null);
      setFetchError(null);
      return;
    }
    setFetchError(null);
    dispatch(getUserById(userId))
      .unwrap()
      .then((data) => setUserDetail(data))
      .catch((err) => setFetchError(err?.message || "Failed to load user details"));
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const isActive = userDetail
    ? userDetail.active === 1 || userDetail.active === true
    : null;

  const isFetching = loading?.getUserById;

  return (
    <>
      {/* Backdrop */}
      <div className="vup-backdrop" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="vup-panel">
        {/* ── Header ── */}
        <div className="vup-header">
          <div className="vup-header-left">
            <div className="vup-header-icon">
              <UserCircle2 size={20} color="white" />
            </div>
            <div>
              <h2 className="vup-title">User Details</h2>
              <p className="vup-subtitle">Full profile and permissions overview</p>
            </div>
          </div>
          <button className="vup-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="vup-body">
          {isFetching ? (
            <div className="vup-loading">
              <Loader2 size={32} className="vup-spin" />
              <p>Loading user details…</p>
            </div>
          ) : fetchError ? (
            <div className="vup-error">
              <XCircle size={28} />
              <p>{fetchError}</p>
              <button className="vup-retry-btn" onClick={() => {
                setFetchError(null);
                dispatch(getUserById(userId!)).unwrap()
                  .then((d) => setUserDetail(d))
                  .catch((e) => setFetchError(e?.message || "Failed to load"));
              }}>
                Retry
              </button>
            </div>
          ) : userDetail ? (
            <>
              {/* ── Avatar + Name + Status ── */}
              <div className="vup-profile-card">
                <div className="vup-avatar-ring">
                  <UserCircle2 size={52} color="#4f46e5" strokeWidth={1.2} />
                </div>
                <div className="vup-profile-info">
                  <div className="vup-profile-name">
                    {`${userDetail.firstName ?? ""} ${userDetail.lastName ?? ""}`.trim() || userDetail.username}
                  </div>
                  <div className="vup-profile-username">@{userDetail.username}</div>
                  <span className={`vup-status-badge ${isActive ? "vup-status-active" : "vup-status-inactive"}`}>
                    <span className="vup-status-dot" />
                    {isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="vup-profile-id">ID #{userDetail.userID}</div>
              </div>

              {/* ── Contact Info ── */}
              <div className="vup-section">
                <div className="vup-section-title">Contact Information</div>
                <div className="vup-info-grid">
                  <InfoRow icon={<Mail size={14} />} label="Email" value={userDetail.email} />
                  <InfoRow icon={<Phone size={14} />} label="Phone" value={userDetail.phone} />
                  <InfoRow icon={<MapPin size={14} />} label="Address" value={userDetail.address} />
                </div>
              </div>

              {/* ── Roles ── */}
              <div className="vup-section">
                <div className="vup-section-header">
                  <div className="vup-section-title">
                    <ShieldCheck size={14} />
                    Roles Assigned
                  </div>
                  <span className="vup-count-pill vup-count-blue">
                    {userDetail.roles?.length ?? 0}
                  </span>
                </div>
                {userDetail.roles && userDetail.roles.length > 0 ? (
                  <div className="vup-chip-list">
                    {userDetail.roles.map((role: any, idx: number) => {
                      const c = getRoleColor(idx);
                      return (
                        <span
                          key={role.roleID ?? idx}
                          className="vup-chip"
                          style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
                        >
                          {role.roleName}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <div className="vup-empty-tag">No roles assigned</div>
                )}
              </div>

              {/* ── Direct Permissions ── */}
              <div className="vup-section">
                <div className="vup-section-header">
                  <div className="vup-section-title">
                    <Lock size={14} />
                    Direct Permissions
                  </div>
                  <span className="vup-count-pill vup-count-amber">
                    {userDetail.directPermissions?.length ?? 0}
                  </span>
                </div>
                {userDetail.directPermissions && userDetail.directPermissions.length > 0 ? (
                  <div className="vup-chip-list">
                    {userDetail.directPermissions.map((perm: any, idx: number) => {
                      const c = getPermColor(idx);
                      return (
                        <span
                          key={perm.permissionID ?? idx}
                          className="vup-chip"
                          style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}` }}
                        >
                          {perm.permissionName}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <div className="vup-empty-tag">No direct permissions</div>
                )}
              </div>

              {/* ── Effective Permissions ── */}
              {userDetail.effectivePermissions && userDetail.effectivePermissions.length > 0 && (
                <div className="vup-section">
                  <div className="vup-section-header">
                    <div className="vup-section-title">
                      <CheckCircle2 size={14} />
                      Effective Permissions
                    </div>
                    <span className="vup-count-pill vup-count-green">
                      {userDetail.effectivePermissions.length}
                    </span>
                  </div>
                  <div className="vup-chip-list">
                    {userDetail.effectivePermissions.map((perm: any, idx: number) => (
                      <span
                        key={perm.permissionID ?? idx}
                        className="vup-chip vup-chip-effective"
                      >
                        {perm.permissionName}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* ── Footer ── */}
        <div className="vup-footer">
          <button className="vup-close-footer-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </>
  );
};

export default ViewUserPanel;
