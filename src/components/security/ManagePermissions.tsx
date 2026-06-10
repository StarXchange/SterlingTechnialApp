import React, { useState, useEffect } from "react";
import { Eye, Edit, Trash2, Search } from "lucide-react";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "../ui/table";
import { SERVER_URL } from "../../utils/constants";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";

interface Permission {
  permissionID: number;
  permissionName: string;
  module: string;
  category: string;
  remarks: string;
  rolePermissions: any;
}

const ManagePermissions: React.FC = () => {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage] = useState<number>(10);

  useEffect(() => {
    const fetchPermissions = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${SERVER_URL}/permissions`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setPermissions(data);
        } else {
          console.error("Failed to fetch permissions:", response.statusText);
        }
      } catch (error) {
        console.error("Error fetching permissions:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPermissions();
  }, []);

  const filteredPermissions = permissions.filter(
    (perm) =>
      perm.permissionName?.toLowerCase().includes(search.toLowerCase()) ||
      perm.module?.toLowerCase().includes(search.toLowerCase()) ||
      perm.category?.toLowerCase().includes(search.toLowerCase()),
  );

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Pagination logic
  const totalItems = filteredPermissions.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPermissions = filteredPermissions.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] =
    useState<Permission | null>(null);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);

  const handleView = async (id: number) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${SERVER_URL}/permissions/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        throw new Error("Failed to fetch permission details");
      }
      const data = await res.json();
      setSelectedPermission(data);
      setViewDialogOpen(true);
    } catch (err) {
      console.error(err);
      alert("Failed to load permission details.");
    }
  };

  const handleEditClick = (perm: Permission) => {
    setEditingPermission(perm);
    setEditDialogOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPermission) return;

    try {
      const token = localStorage.getItem("token");
      const { permissionID, permissionName, module, category, remarks } = editingPermission;
      const res = await fetch(`${SERVER_URL}/permissions/${permissionID}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          permissionName,
          module,
          category,
          remarks
        }),
      });

      if (res.ok) {
        setPermissions((prev) => 
          prev.map((p) => p.permissionID === permissionID ? editingPermission : p)
        );
        setEditDialogOpen(false);
        alert("Permission updated successfully.");
      } else {
        throw new Error("Failed to update permission");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to update permission.");
    }
  };

  const handleDelete = async (id: number) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this permission?",
    );
    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${SERVER_URL}/permissions/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setPermissions((prev) => prev.filter((p) => p.permissionID !== id));
        alert("Permission deleted successfully.");
      } else {
        throw new Error("Failed to delete permission");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete permission.");
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">Manage Permissions</h2>
      </div>

      <div className="flex items-center space-x-2 border border-gray-300 rounded-md px-3 py-2 w-full max-w-sm mb-6">
        <Search className="w-5 h-5 text-gray-500" />
        <input
          type="text"
          placeholder="Search permissions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 outline-none text-sm text-gray-700 bg-transparent"
        />
      </div>

      <div className="border border-gray-200 rounded-md overflow-hidden">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="w-16">S/N</TableHead>
              <TableHead>Permission Name</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Remarks</TableHead>
              <TableHead className="w-32 text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-gray-500"
                >
                  Loading permissions...
                </TableCell>
              </TableRow>
            ) : paginatedPermissions.length > 0 ? (
              paginatedPermissions.map((perm, index) => (
                <TableRow key={perm.permissionID} className="hover:bg-gray-50">
                  <TableCell className="font-medium text-gray-600">
                    {startIndex + index + 1}
                  </TableCell>
                  <TableCell>{perm.permissionName}</TableCell>
                  <TableCell>{perm.module || "-"}</TableCell>
                  <TableCell>{perm.category || "-"}</TableCell>
                  <TableCell>{perm.remarks || "-"}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        className="text-blue-600 hover:text-blue-800 p-1 rounded-md hover:bg-blue-50 transition-colors"
                        onClick={() => handleView(perm.permissionID)}
                      >
                        <Eye size={18} />
                      </button>
                      <button 
                        className="text-orange-500 hover:text-orange-700 p-1 rounded-md hover:bg-orange-50 transition-colors"
                        onClick={() => handleEditClick(perm)}
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        className="text-red-600 hover:text-red-800 p-1 rounded-md hover:bg-red-50 transition-colors"
                        onClick={() => handleDelete(perm.permissionID)}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-gray-500"
                >
                  No permissions found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {!loading && totalItems > 0 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
          <div>
            Showing {startIndex + 1} to{" "}
            {Math.min(startIndex + itemsPerPage, totalItems)} of {totalItems}{" "}
            entries
          </div>
          <div className="flex space-x-1">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 flex items-center"
            >
              Previous
            </button>

            {/* Simple page numbers */}
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              // Logic to show a few pages around current page
              .filter(
                (p) =>
                  p === 1 ||
                  p === totalPages ||
                  (p >= currentPage - 2 && p <= currentPage + 2),
              )
              .map((page, index, array) => {
                // Add ellipsis logic if needed for large number of pages
                const isEllipsis = index > 0 && page - (array[index - 1] ?? page) > 1;
                return (
                  <React.Fragment key={page}>
                    {isEllipsis && (
                      <span className="px-2 py-1 text-gray-400">...</span>
                    )}
                    <button
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1 border rounded-md ${
                        currentPage === page
                          ? "bg-blue-50 border-blue-500 text-blue-600 font-medium"
                          : "border-gray-300 hover:bg-gray-50 text-gray-600"
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              disabled={currentPage === totalPages}
              className="px-3 py-1 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 flex items-center"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Edit Permission Modal */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => setEditDialogOpen(open ?? false)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Permission</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="grid gap-4 py-4">
            {editingPermission && (
              <>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label className="text-right font-medium">Name:</label>
                  <input
                    type="text"
                    value={editingPermission.permissionName}
                    onChange={(e) => setEditingPermission({...editingPermission, permissionName: e.target.value})}
                    className="col-span-3 p-2 border border-gray-300 rounded-md outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label className="text-right font-medium">Module:</label>
                  <input
                    type="text"
                    value={editingPermission.module || ""}
                    onChange={(e) => setEditingPermission({...editingPermission, module: e.target.value})}
                    className="col-span-3 p-2 border border-gray-300 rounded-md outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label className="text-right font-medium">Category:</label>
                  <input
                    type="text"
                    value={editingPermission.category || ""}
                    onChange={(e) => setEditingPermission({...editingPermission, category: e.target.value})}
                    className="col-span-3 p-2 border border-gray-300 rounded-md outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <label className="text-right font-medium">Remarks:</label>
                  <input
                    type="text"
                    value={editingPermission.remarks || ""}
                    onChange={(e) => setEditingPermission({...editingPermission, remarks: e.target.value})}
                    className="col-span-3 p-2 border border-gray-300 rounded-md outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setEditDialogOpen(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Save Changes
                  </button>
                </div>
              </>
            )}
          </form>
        </DialogContent>
      </Dialog>

      {/* Permission Details Modal */}
      <Dialog open={viewDialogOpen} onOpenChange={(open) => setViewDialogOpen(open ?? false)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Permission Details</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {selectedPermission ? (
              <>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold text-right col-span-1">Name:</span>
                  <span className="col-span-3">
                    {selectedPermission.permissionName}
                  </span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold text-right col-span-1">
                    Module:
                  </span>
                  <span className="col-span-3">
                    {selectedPermission.module || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold text-right col-span-1">
                    Category:
                  </span>
                  <span className="col-span-3">
                    {selectedPermission.category || "-"}
                  </span>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <span className="font-bold text-right col-span-1">
                    Remarks:
                  </span>
                  <span className="col-span-3">
                    {selectedPermission.remarks || "-"}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center text-gray-500 py-4">
                Loading details...
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ManagePermissions;
