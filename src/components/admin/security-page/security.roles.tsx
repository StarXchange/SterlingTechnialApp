//@ts-nocheck
import { useEffect, useState } from "react";
import { Eye, Edit, Trash2 } from "lucide-react";
import { Button } from "../../ui/new-button";
import { useAppDispatch, useAppSelector } from "../../../hooks/use-apps";
import ConfirmationModal from "../../Modals/ConfirmationModal";
import SearchBar from "../../SearchBar";
import {
  clearMessages,
  deleteRole,
  getAllRoles,
  selectRoles,
} from "../../../features/reducers/adminReducers/roleSlice";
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
  setShowCreateRoleDialog,
  setShowDeleteRoleDialog,
  setShowEditRoleDialog,
  setShowViewRoleDetailsDialog,
} from "../../../features/reducers/uiReducers/uiSlice";
import type { Role } from "../../../types/role";
import { CreateRole, EditRole, ViewRole } from "../../components.roles";

const SecurityRoles = () => {
  const dispatch = useAppDispatch();

  const { roles, success, loading, error } = useAppSelector(selectRoles);
  const { showDeleteRoleDialog } = useAppSelector(selectUiState);

  const [roleToEdit, setRoleToEdit] = useState<Role | null>(null);
  const [roleToView, setRoleToView] = useState<number | null>(null);

  const [searchTerm, setSearchTerm] = useState("");

  const safeRoles = Array.isArray(roles)
    ? roles
    : roles?.data && Array.isArray(roles.data)
      ? roles.data
      : [];

  const filteredRoles = safeRoles.filter((role) =>
    role.roleName?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 5;
  const totalPages = Math.ceil(filteredRoles.length / rowsPerPage);

  const [roleIdToDelete, setRoleIdToDelete] = useState<
    number | null | undefined
  >(null);

  const currentData = filteredRoles.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  useEffect(() => {
    dispatch(getAllRoles());
  }, [dispatch]);

  const confirmDeleteRole = async (roleId: number | null | undefined) => {
    if (roleId === null || roleId === undefined) {
      console.log("No Role Id");
      return;
    }

    try {
      await dispatch(deleteRole(roleId)).unwrap();
      dispatch(clearMessages());
      setRoleIdToDelete(null);
      dispatch(setShowDeleteRoleDialog(false));
      dispatch(getAllRoles()); // Refresh the tables
    } catch (err) {
      console.log(err);
    }
  };

  if (error.getAllRoles) {
    console.error("Error fetching Roles:", error);
  }

  return (
    <div className="p-4 flex flex-col gap-6 bg-[#f8f9fa] min-h-[calc(100vh_-_64px)]">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-[#111827]">Manage Roles</h1>
        <p className="text-sm text-gray-500">
          View, create, edit, and manage access roles across the system.
        </p>
      </div>

      <div className="flex flex-wrap gap-4 items-center mb-4">
        <SearchBar
          placeholder="Search by name or description..."
          value={searchTerm}
          onChange={setSearchTerm}
        />
        <Button
          className="bg-primary-blue text-white"
          onClick={() => dispatch(setShowCreateRoleDialog(true))}
        >
          Add New Role
        </Button>
      </div>

      {loading.getAllRoles ? (
        <div className="flex justify-center items-center h-[200px] text-base text-neutral-gray">
          Loading...
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden shadow-tableShadow">
          <Table className="border-collapse">
            <TableHeader>
              <TableRow>
                <TableHead>S/N</TableHead>
                <TableHead>Role Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Created Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white">
              {currentData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-neutral-placeholder p-6"
                  >
                    No roles found
                  </TableCell>
                </TableRow>
              ) : (
                currentData.map((role, index) => (
                  <TableRow key={role.roleID}>
                    <TableCell>
                      {(currentPage - 1) * rowsPerPage + index + 1}
                    </TableCell>
                    <TableCell>{role.roleName}</TableCell>
                    <TableCell>{role.roleDescription}</TableCell>
                    <TableCell>
                      {role.submittedOn
                        ? new Date(role.submittedOn).toLocaleDateString()
                        : "N/A"}
                    </TableCell>
                    <TableCell className="flex gap-2 items-center justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-neutral-gray hover:text-primary-blue"
                        onClick={() => {
                          setRoleToView(role.roleID);
                          dispatch(setShowViewRoleDetailsDialog(true));
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-neutral-gray hover:text-primary-blue"
                        onClick={() => {
                          setRoleToEdit(role);
                          dispatch(setShowEditRoleDialog(true));
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-neutral-gray hover:text-red-600"
                        onClick={() => {
                          setRoleIdToDelete(role.roleID);
                          dispatch(setShowDeleteRoleDialog(true));
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="flex justify-between items-center px-4 w-full mt-4">
            <div className="text-sm text-neutral-gray">
              Showing{" "}
              <span className="font-medium">
                {filteredRoles.length > 0
                  ? `${(currentPage - 1) * rowsPerPage + 1} to ${Math.min(
                      currentPage * rowsPerPage,
                      filteredRoles.length,
                    )} of ${filteredRoles.length}`
                  : "0 to 0 of 0"}
              </span>{" "}
              Roles
            </div>

            <Pagination className="flex items-end w-max !mx-0 ml-auto">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    className="bg-primary-blue cursor-pointer flex items-center text-white hover:bg-primary-blue/75"
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                  />
                </PaginationItem>

                {Array.from({ length: totalPages }, (_, i) => (
                  <PaginationItem key={i + 1} className="cursor-pointer">
                    <PaginationLink
                      isActive={currentPage === i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}

                <PaginationItem>
                  <PaginationNext
                    className="bg-primary-blue cursor-pointer flex items-center text-white hover:bg-primary-blue/75"
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}

      <CreateRole />
      <EditRole role={roleToEdit} />
      <ViewRole roleId={roleToView} />

      {showDeleteRoleDialog && (
        <ConfirmationModal
          title="Delete Role"
          message="Are you sure you want to delete this Role and its related units? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          onConfirm={() => confirmDeleteRole(roleIdToDelete)}
          onCancel={() => dispatch(setShowDeleteRoleDialog(false))}
          isLoading={loading.deleteRole}
        />
      )}
    </div>
  );
};

export default SecurityRoles;
