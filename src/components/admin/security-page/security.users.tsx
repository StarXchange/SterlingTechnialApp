//@ts-nocheck
import { useEffect, useState, useRef } from "react";
import { Eye, Edit, Trash2, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { Button } from "../../ui/new-button";
import { useAppDispatch, useAppSelector } from "../../../hooks/use-apps";
import ConfirmationModal from "../../Modals/ConfirmationModal";
import SearchBar from "../../SearchBar";
import {
  clearMessages,
  deleteUser,
  getAllUsers,
  activateUser,
  deactivateUser,
  selectUsers,
} from "../../../features/reducers/adminReducers/userSlice";
import ManageUserRoles from "./ManageUserRoles";
import ManageUserPermissions from "./ManageUserPermissions";
import ViewUserPanel from "./ViewUserPanel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../../ui/pagination";
import {
  selectUiState,
  setShowCreateUserDialog,
  setShowDeleteUserDialog,
  setShowEditUserDialog,
} from "../../../features/reducers/uiReducers/uiSlice";
import type { User } from "../../../types/user";
import { CreateUser, EditUser } from "../../components.users";
import "./SecurityUsers.css";

const PAGE_SIZE = 10;

/* ── Role colour palette — cycles through a set of harmonious hues ── */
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

const ManageUsers = () => {
  const dispatch = useAppDispatch();
  const {
    users: storeUsers,
    totalUsers: totalUsersFromStore,
    loading,
    error,
  } = useAppSelector(selectUsers);
  const { showDeleteUserDialog } = useAppSelector(selectUiState);

  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [userIdToDelete, setUserIdToDelete] = useState<number | null>(null);
  const [manageRolesUser, setManageRolesUser] = useState<User | null>(null);
  const [showManageRoles, setShowManageRoles] = useState(false);
  const [managePermsUser, setManagePermsUser] = useState<User | null>(null);
  const [showManagePerms, setShowManagePerms] = useState(false);

  const [viewUserId, setViewUserId] = useState<number | null>(null);
  const [showViewPanel, setShowViewPanel] = useState(false);

  /* activate/deactivate per-row loading */
  const [togglingUserId, setTogglingUserId] = useState<number | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  /* ── Client-side cache ── */
  const [cachedUsers, setCachedUsers] = useState<User[]>([]);
  const fetchedRef = useRef(false);

  /* ── Initial load ── */
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    dispatch(getAllUsers({ page: 1, pageSize: 200 }));
  }, [dispatch]);

  /* ── Sync store → cache ── */
  useEffect(() => {
    if (Array.isArray(storeUsers)) {
      setCachedUsers(storeUsers);
    }
  }, [storeUsers]);

  /* ── Search filter (client-side) ── */
  const filtered = cachedUsers.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      u.username?.toLowerCase().includes(q) ||
      u.firstName?.toLowerCase().includes(q) ||
      u.lastName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

  /* ── Pagination ── */
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const currentData = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  /* ── Pagination page numbers ── */
  const renderPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    const left = Math.max(1, currentPage - 2);
    const right = Math.min(totalPages, currentPage + 2);
    if (left > 1) { pages.push(1); if (left > 2) pages.push("ellipsis"); }
    for (let p = left; p <= right; p++) pages.push(p);
    if (right < totalPages) { if (right < totalPages - 1) pages.push("ellipsis"); pages.push(totalPages); }
    return pages.map((p, idx) =>
      p === "ellipsis" ? (
        <PaginationItem key={`el-${idx}`}>
          <span style={{ padding: "0 .5rem" }}>…</span>
        </PaginationItem>
      ) : (
        <PaginationItem key={p} className="su-pagination-item">
          <PaginationLink isActive={currentPage === p} onClick={() => setCurrentPage(p)}>
            {p}
          </PaginationLink>
        </PaginationItem>
      )
    );
  };

  /* ── Delete ── */
  const confirmDelete = async (userId: number | null) => {
    if (!userId) return;
    try {
      await dispatch(deleteUser(userId)).unwrap();
      dispatch(clearMessages());
      setUserIdToDelete(null);
      dispatch(setShowDeleteUserDialog(false));
      dispatch(getAllUsers({ page: 1, pageSize: 200 }));
    } catch (err) {
      console.error(err);
    }
  };

  /* ── Activate / Deactivate ── */
  const handleToggleActive = async (user: User) => {
    const isActive = user.active === 1 || user.active === true;
    setTogglingUserId(user.userID);
    try {
      if (isActive) {
        await dispatch(deactivateUser(user.userID)).unwrap();
      } else {
        await dispatch(activateUser(user.userID)).unwrap();
      }
      // Refresh cache from store (store is updated optimistically in reducer)
    } catch (err) {
      console.error("Toggle active failed", err);
    } finally {
      setTogglingUserId(null);
    }
  };

  const isLoading = loading?.getAllUsers;

  return (
    <div className="su-users-container">
      {/* ── Page heading ── */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-[#111827]">Manage Users</h1>
        <p className="text-sm text-gray-500">
          View, search, and manage all system users, their roles and permissions.
        </p>
      </div>

      {/* ── Toolbar ── */}
      <div className="su-users-header">
        <SearchBar
          placeholder="Search by username, name or email…"
          value={searchTerm}
          onChange={setSearchTerm}
        />
        <Button
          className="su-add-user-btn"
          onClick={() => dispatch(setShowCreateUserDialog(true))}
        >
          Add New User
        </Button>
      </div>

      {/* ── Table ── */}
      {isLoading ? (
        <div className="su-loading-container">Loading users…</div>
      ) : (
        <div className="su-table-container">
          <Table className="su-users-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">S/N</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead className="text-center">Permissions</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="su-table-body">
              {currentData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="su-no-data-cell">
                    {searchTerm ? "No users match your search." : "No users found."}
                  </TableCell>
                </TableRow>
              ) : (
                currentData.map((user, index) => {
                  const globalIndex = (currentPage - 1) * PAGE_SIZE + index;
                  const permCount = user.directPermissions?.length ?? 0;
                  const isActive = user.active === 1 || user.active === true;
                  const isToggling = togglingUserId === user.userID;

                  return (
                    <TableRow key={user.userID ?? globalIndex} className={!isActive ? "su-row-inactive" : ""}>
                      {/* S/N */}
                      <TableCell className="text-gray-500 text-sm">
                        {globalIndex + 1}
                      </TableCell>

                      {/* Username */}
                      <TableCell className="su-username-cell font-medium">
                        {user.username || "—"}
                      </TableCell>

                      {/* Full Name */}
                      <TableCell className="su-fullname-cell">
                        {`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "—"}
                      </TableCell>

                      {/* Email */}
                      <TableCell className="su-email-cell text-sm">
                        {user.email || "—"}
                      </TableCell>

                      {/* Status badge */}
                      <TableCell>
                        <span className={`su-status-badge ${isActive ? "su-status-active" : "su-status-inactive"}`}>
                          <span className="su-status-dot" />
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </TableCell>

                      {/* Roles — coloured chips */}
                      <TableCell>
                        <div className="su-role-chips">
                          {user.roles && user.roles.length > 0 ? (
                            user.roles.map((role, ri) => {
                              const c = getRoleColor(ri);
                              return (
                                <span
                                  key={role.roleID ?? ri}
                                  className="su-role-chip"
                                  style={{
                                    background: c.bg,
                                    color: c.text,
                                    border: `1px solid ${c.border}`,
                                  }}
                                >
                                  {role.roleName}
                                </span>
                              );
                            })
                          ) : (
                            <span className="su-no-roles">No roles</span>
                          )}
                        </div>
                      </TableCell>

                      {/* Permissions — clickable count badge */}
                      <TableCell className="text-center">
                        <button
                          className="su-perms-badge"
                          title={`${permCount} permission${permCount !== 1 ? "s" : ""} assigned — click to manage`}
                          onClick={() => {
                            setManagePermsUser(user);
                            setShowManagePerms(true);
                          }}
                        >
                          {permCount}
                        </button>
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="su-actions-cell">
                        {/* Manage Roles */}
                        <Button
                          size="sm"
                          className="su-manage-roles-btn"
                          onClick={() => {
                            setManageRolesUser(user);
                            setShowManageRoles(true);
                          }}
                        >
                          <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                          Manage Roles
                        </Button>

                        {/* Activate / Deactivate toggle */}
                        <button
                          className={`su-toggle-active-btn ${isActive ? "su-btn-deactivate" : "su-btn-activate"}`}
                          title={isActive ? "Deactivate user" : "Activate user"}
                          disabled={isToggling}
                          onClick={() => handleToggleActive(user)}
                        >
                          {isToggling ? (
                            <span className="su-toggling-spinner" />
                          ) : isActive ? (
                            <UserX className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          {isToggling ? "…" : isActive ? "Deactivate" : "Activate"}
                        </button>

                        {/* View */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-neutral-gray hover:text-primary-blue"
                          title="View user details"
                          onClick={() => {
                            setViewUserId(user.userID);
                            setShowViewPanel(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-neutral-gray hover:text-primary-blue"
                          title="Edit user"
                          onClick={() => {
                            setUserToEdit(user);
                            dispatch(setShowEditUserDialog(true));
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>

                        {/* Delete */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-neutral-gray hover:text-red-600"
                          title="Delete user"
                          onClick={() => {
                            setUserIdToDelete(user.userID);
                            dispatch(setShowDeleteUserDialog(true));
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          <div className="su-pagination-container">
            <div className="su-pagination-info">
              Showing{" "}
              <span className="su-pagination-numbers">
                {filtered.length > 0
                  ? `${(currentPage - 1) * PAGE_SIZE + 1} to ${Math.min(
                      currentPage * PAGE_SIZE,
                      filtered.length
                    )} of ${filtered.length}`
                  : "0 to 0 of 0"}
              </span>{" "}
              Users
            </div>

            <Pagination className="su-pagination-controls">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    className="su-pagination-prev"
                    onClick={() =>
                      setCurrentPage((p) => Math.max(p - 1, 1))
                    }
                  />
                </PaginationItem>
                {renderPageNumbers()}
                <PaginationItem>
                  <PaginationNext
                    className="su-pagination-next"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(p + 1, totalPages))
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <CreateUser />
      <EditUser user={userToEdit} />

      {/* Manage Roles slide-over */}
      <ManageUserRoles
        user={manageRolesUser}
        isOpen={showManageRoles}
        onClose={() => {
          setShowManageRoles(false);
          setManageRolesUser(null);
          dispatch(getAllUsers({ page: 1, pageSize: 200 }));
        }}
      />

      {/* Manage Permissions slide-over */}
      <ManageUserPermissions
        user={managePermsUser}
        isOpen={showManagePerms}
        onClose={() => {
          setShowManagePerms(false);
          setManagePermsUser(null);
          dispatch(getAllUsers({ page: 1, pageSize: 200 }));
        }}
      />

      {/* View User slide-over */}
      <ViewUserPanel
        userId={viewUserId}
        isOpen={showViewPanel}
        onClose={() => {
          setShowViewPanel(false);
          setViewUserId(null);
        }}
      />

      {showDeleteUserDialog && (
        <ConfirmationModal
          title="Delete User"
          message="Are you sure you want to delete this user? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          onConfirm={() => confirmDelete(userIdToDelete)}
          onCancel={() => dispatch(setShowDeleteUserDialog(false))}
          isLoading={loading?.deleteUser}
        />
      )}
    </div>
  );
};

export default ManageUsers;
