//@ts-nocheck
import { OutsideDismissDialog, Dialog } from "./ui/dialog";
import { X } from "lucide-react";
import {
  selectUiState,
  setShowCreateRoleDialog,
  setShowEditRoleDialog,
  setShowViewRoleDetailsDialog,
} from "../features/reducers/uiReducers/uiSlice";
import { Card, CardContent } from "./ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";
import { Input } from "./ui/new-input";
import { Button } from "./ui/new-button";
import { z } from "zod";
import { useAppDispatch, useAppSelector } from "../hooks/use-apps";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import {
  clearMessages,
  createRole,
  getRoleDetails,
  assignPermission,
  selectRoles,
  updateRole,
} from "../features/reducers/adminReducers/roleSlice";
import {
  getAllPermissions,
  selectPermissions,
} from "../features/reducers/adminReducers/permissionSlice";
import type { Role } from "../types/role";
import { useToast } from "./ui/use-toast";

const createRoleSchema = z.object({
  roleName: z.string().min(1, "Role name is required"),
  roleDescription: z.string(),
});

export const CreateRole = () => {
  const { toast } = useToast();
  const dispatch = useAppDispatch();
  const { showCreateRoleDialog } = useAppSelector(selectUiState);
  const { loading: roleLoading } = useAppSelector(selectRoles);
  const {
    permissions,
    loading: permissionLoading,
    error: permissionError,
  } = useAppSelector(selectPermissions);

  const [step, setStep] = useState<"details" | "permissions">("details");
  const [createdRoleId, setCreatedRoleId] = useState<number | null>(null);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);
  const [permissionSearch, setPermissionSearch] = useState("");

  const filteredPermissions = permissions.filter((permission) => {
    const search = permissionSearch.trim().toLowerCase();

    if (!search) {
      return true;
    }

    return (
      permission.permissionName?.toLowerCase().includes(search) ||
      String(permission.permissionID).includes(search)
    );
  });

  const form = useForm<z.infer<typeof createRoleSchema>>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      roleName: "",
      roleDescription: "",
    },
  });

  useEffect(() => {
    if (showCreateRoleDialog) {
      dispatch(getAllPermissions());
    } else {
      form.reset();
      setStep("details");
      setCreatedRoleId(null);
      setSelectedPermissionIds([]);
      setPermissionSearch("");
      dispatch(clearMessages());
    }
  }, [dispatch, form, showCreateRoleDialog]);

  const closeCreateRoleDialog = () => {
    dispatch(setShowCreateRoleDialog(false));
  };

  const togglePermission = (permissionId: number) => {
    setSelectedPermissionIds((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId]
    );
  };

  const handleCreateRole = async (data: z.infer<typeof createRoleSchema>) => {
    try {
      const createdRoleResponse = await dispatch(
        createRole({
          roleName: data.roleName,
          roleDescription: data.roleDescription,
        })
      ).unwrap();

      const newRoleId =
        createdRoleResponse?.roleID ??
        createdRoleResponse?.id ??
        createdRoleResponse?.data?.roleID ??
        createdRoleResponse?.data?.id ??
        null;

      if (!newRoleId) {
        throw new Error("Role was created, but no role ID was returned.");
      }

      setCreatedRoleId(newRoleId);
      setStep("permissions");
      dispatch(getAllPermissions());
      toast({
        title: "Role created",
        description: "Now choose the permissions to assign.",
        variant: "success",
        duration: 2500,
      });
    } catch (error) {
      console.error("Failed to create Role:", error);
      toast({
        title: "Failed to create role!",
        variant: "destructive",
        duration: 3000,
      });
    }
  };

  const handleAssignPermissions = async () => {
    if (!createdRoleId) {
      toast({
        title: "Missing role",
        description: "Create the role first before assigning permissions.",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    try {
      await dispatch(
        assignPermission({
          roleId: createdRoleId,
          permissionIds: selectedPermissionIds,
        })
      ).unwrap();

      dispatch(clearMessages());
      toast({
        title: "Permissions assigned",
        description: "The new role is ready to use.",
        variant: "success",
        duration: 3000,
      });
      closeCreateRoleDialog();
    } catch (error) {
      console.error("Failed to assign permissions:", error);
      toast({
        title: "Failed to assign permissions!",
        variant: "destructive",
        duration: 3000,
      });
    }
  };

  return (
    <OutsideDismissDialog
      open={showCreateRoleDialog}
      maxWidth="1280px"
      onOpenChange={(open) => {
        if (!open) {
          closeCreateRoleDialog();
        }
      }}
    >
      <Card className="border-0 shadow-none bg-gradient-to-br from-slate-50 to-white relative overflow-hidden w-full max-w-7xl max-h-[90vh]">
        <button
          onClick={closeCreateRoleDialog}
          className="absolute right-4 top-4 rounded-full p-2 text-gray-500 hover:bg-gray-200/60 hover:text-gray-800 transition-colors z-10"
        >
          <X className="h-5 w-5" />
        </button>
        <CardContent className="p-0 flex flex-col max-h-[90vh]">
          <div className="border-b border-gray-100 px-8 pt-8 pb-5">
            <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pr-8">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-primary-blue font-semibold">
                  Roles
                </p>
                <h3 className="font-bold text-2xl text-gray-900 mt-2">
                  {step === "details" ? "Create a new role" : "Assign permissions"}
                </h3>
                <p className="text-sm text-gray-500 mt-2 max-w-xl">
                  {step === "details"
                    ? "Start by giving the role a name and description."
                    : "Pick the permissions that should be available to this role."}
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-gray-200 px-4 py-3 shadow-sm min-w-[180px]">
                <div className="flex items-center justify-between text-xs text-gray-500 uppercase tracking-wide">
                  <span>Step</span>
                  <span>{step === "details" ? "1 of 2" : "2 of 2"}</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-blue transition-all duration-300"
                    style={{ width: step === "details" ? "50%" : "100%" }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-8 py-6 sm:py-7 flex-1 min-h-0 overflow-y-auto">
            {step === "details" ? (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleCreateRole)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="roleName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="E.g. Finance Admin" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="roleDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Input placeholder="E.g. Manages finance approvals" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={closeCreateRoleDialog}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="bg-primary-blue text-white min-w-[160px]"
                      loading={roleLoading.createRole}
                      disabled={roleLoading.createRole}
                    >
                      Create Role & Continue
                    </Button>
                  </div>
                </form>
              </Form>
            ) : (
              <div className="space-y-6 flex flex-col min-h-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-widest text-gray-400">Role ID</p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">{createdRoleId}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                    <p className="text-xs uppercase tracking-widest text-gray-400">Selected permissions</p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">{selectedPermissionIds.length}</p>
                  </div>
                </div>

                <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col min-h-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">Available permissions</h4>
                      <p className="text-sm text-gray-500">Choose one or more permissions to attach to this role.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedPermissionIds([])}
                    >
                      Clear
                    </Button>
                  </div>

                  <div className="mb-4">
                    <Input
                      value={permissionSearch}
                      onChange={(event) => setPermissionSearch(event.target.value)}
                      placeholder="Search permissions by name or ID"
                    />
                  </div>

                  {permissionLoading.getAllPermissions ? (
                    <div className="flex items-center justify-center h-40 text-sm text-gray-500">
                      Loading permissions...
                    </div>
                  ) : permissionError.getAllPermissions ? (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      Unable to load permissions. Please try again.
                    </div>
                  ) : filteredPermissions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                      No permissions match your search.
                    </div>
                  ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[45vh] sm:max-h-[50vh] overflow-y-auto pr-1 sm:pr-2 pb-2">
                      {filteredPermissions.map((permission) => {
                        const checked = selectedPermissionIds.includes(permission.permissionID);

                        return (
                          <label
                            key={permission.permissionID}
                            className={`group flex cursor-pointer items-start gap-4 rounded-2xl border p-4 transition-all duration-200 ${
                              checked
                                ? "border-primary-blue bg-blue-50 shadow-sm"
                                : "border-gray-200 bg-white hover:border-primary-blue/50 hover:shadow-sm"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(permission.permissionID)}
                              className="mt-1 h-5 w-5 rounded border-gray-300 text-primary-blue focus:ring-primary-blue shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-col gap-1.5">
                                <p className="font-bold text-[15px] text-gray-900 leading-tight whitespace-normal break-words" title={permission.permissionName}>
                                  {permission.permissionName}
                                </p>
                                <span className="inline-flex w-fit rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border border-slate-200">
                                  PID: {permission.permissionID}
                                </span>
                              </div>
                              {permission.remarks ? (
                                <p className="mt-2 text-xs text-gray-500 line-clamp-2">{permission.remarks}</p>
                              ) : null}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex justify-between gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("details")}
                  >
                    Back
                  </Button>
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" onClick={closeCreateRoleDialog}>
                      Save Later
                    </Button>
                    <Button
                      type="button"
                      className="bg-primary-blue text-white min-w-[180px]"
                      loading={roleLoading.assignPermission}
                      disabled={roleLoading.assignPermission}
                      onClick={handleAssignPermissions}
                    >
                      Assign Permissions
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </OutsideDismissDialog>
  );
};

interface EditRoleProps {
  role: Role | null;
}

export const EditRole = ({ role }: EditRoleProps) => {
  const dispatch = useAppDispatch();
  const { showEditRoleDialog } = useAppSelector(selectUiState);
  const { success, loading, error } = useAppSelector(selectRoles);

  const form = useForm<z.infer<typeof createRoleSchema>>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      roleName: "",
      roleDescription: "",
    },
  });

  useEffect(() => {
    if (role && role.roleID) {
      form.reset({
        roleName: role.roleName || "",
        roleDescription: role.roleDescription || "",
      });
    }
  }, [role, form]);

  async function onSubmit(data: z.infer<typeof createRoleSchema>) {
    if (!role || !role.roleID) {
      console.error("Cannot update Role: No Role ID available");
      return;
    }

    dispatch(
      updateRole({
        roleID: role.roleID,
        data: {
          roleName: data.roleName,
          roleDescription: data.roleDescription,
        },
      })
    );
  }

  if (success.updateRole) {
    dispatch(clearMessages());
    dispatch(setShowEditRoleDialog(false));
  } else if (error.updateRole) {
    console.log(error.updateRole);
  }

  return (
    <OutsideDismissDialog
      open={showEditRoleDialog}
      onOpenChange={setShowEditRoleDialog}
    >
      <Card>
        <CardContent className="pt-6">
          <h3 className="font-semibold text-xl mb-4">Edit Role</h3>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="roleName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="E.g Role 1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="roleDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input placeholder="E.g Role 1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button // @ts-ignore
                type="submit"
                className="w-full bg-primary-blue text-white"
                loading={loading.updateRole}
                disabled={loading.updateRole}
              >
                Edit Role
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </OutsideDismissDialog>
  );
};

export const ViewRole = ({ roleId }: { roleId: number | null }) => { 
  const dispatch = useAppDispatch();
  const { showViewRoleDetailsDialog } = useAppSelector(selectUiState);
  const { role, loading, error } = useAppSelector(selectRoles);

  useEffect(() => {
    if (roleId && showViewRoleDetailsDialog) {
      dispatch(getRoleDetails(roleId));
    }
  }, [roleId, showViewRoleDetailsDialog, dispatch]);

  const fullRoleInfo = Array.isArray(role) ? undefined : (role?.data || role);
  const totalPermissions = fullRoleInfo?.permissions?.length ?? 0;

  return (
    <Dialog
      open={showViewRoleDetailsDialog}
      onOpenChange={setShowViewRoleDetailsDialog}
      maxWidth="700px"
    >
      <Card className="w-full max-h-[85vh] overflow-y-auto border-0 shadow-none">
        <CardContent className="p-8">
          <div className="flex items-center justify-between mb-8 pb-5 border-b border-gray-100">
            <div>
              <h3 className="font-bold text-3xl text-gray-900 mb-1">
                {fullRoleInfo?.roleName || "Role Details"}
              </h3>
              <p className="text-gray-500 text-base">
                {fullRoleInfo?.roleDescription || "No description provided."}
              </p>
            </div>
            <div className="bg-[#eef2ff] text-[#4f46e5] px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap">
              Role ID: {roleId}
            </div>
          </div>

          {loading.getRoleDetails ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-blue"></div>
            </div>
          ) : error.getRoleDetails ? (
            <div className="text-red-600 bg-red-50 p-5 rounded-lg border border-red-100 text-sm">
              Failed to load role details. Please try again.
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="flex items-center gap-2 font-semibold text-lg text-gray-800 mb-4">
                      <span className="bg-[#fff7ed] text-[#ea580c] p-1.5 rounded-lg shadow-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                      </span>
                      Assigned Permissions
                    </h4>
                  </div>
                  <div className="text-sm text-gray-500 ml-4">Total Permissions: <span className="font-semibold text-gray-700">{totalPermissions}</span></div>
                </div>

                  {fullRoleInfo?.permissions && fullRoleInfo.permissions.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-2">
                      {fullRoleInfo.permissions.map((perm: any) => (
                        <div
                          key={perm.permissionID}
                          className="bg-[#f9fafb] border border-gray-200 p-4 rounded-xl flex items-start gap-4 hover:border-primary-blue hover:shadow-sm transition-all duration-200"
                        >
                          <div className="mt-1 bg-green-100 text-green-600 rounded-full p-1 shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-[14px] text-gray-800 leading-tight mb-1 whitespace-normal break-words" title={perm.permissionName}>
                              {perm.permissionName}
                            </p>
                            <span className="inline-block rounded-md bg-white border border-gray-200 px-1.5 py-0.5 text-[10px] font-mono text-gray-400">
                              PID: {perm.permissionID}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                ) : (
                  <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-10 flex flex-col items-center justify-center text-center">
                    <div className="bg-white p-3 rounded-full shadow-sm mb-3">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    </div>
                    <p className="text-gray-600 font-medium">No permissions found</p>
                    <p className="text-gray-400 text-sm mt-1">This role doesn't have any permissions assigned to it yet.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-8 pt-5 border-t border-gray-100 flex justify-end">
            <Button 
              variant="outline" 
              onClick={() => dispatch(setShowViewRoleDetailsDialog(false))}
              className="px-6 py-2.5 shadow-sm"
            >
              Close
            </Button>
          </div>
        </CardContent>
      </Card>
    </Dialog>
  );
};

