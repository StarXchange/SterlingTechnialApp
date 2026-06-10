//@ts-nocheck
//@ts-nocheck
import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit"
import type {
  User,
  CreateUserRequest,
  UpdateUserRequest,
  ChangePasswordRequest,
  AssignRoleRequest,
  UsersResponse,
  UserState,
} from "../../../types/user"
import { decryptData } from "../../../utils/encrypt-utils";
import type { RootState } from "../../store"

const API_BASE_URL = "https://gibsucrapi.newgibsonline.com/api"

// You'll need to get this token from your auth system
const getAuthToken = () => {
  try {
    const encryptedToken = localStorage.getItem("token");
    if (!encryptedToken) return null;
    return decryptData(encryptedToken);
  } catch (err) {
    console.warn("Failed to get token", err);
    return null;
  }
};
// Async thunks
export const getAllUsers = createAsyncThunk(
  "users/getAllUsers",
  async ({ page = 1, pageSize = 50 }: { page?: number; pageSize?: number } = {}, { rejectWithValue }) => {
        try {
const AUTH_TOKEN = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/Users?page=${page}&pageSize=${pageSize}`, {
        method: "GET",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data: UsersResponse = await response.json()
      return data
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch users")
    }
  },
)

export const getUserById = createAsyncThunk("users/getUserById", async (userId: number, { rejectWithValue }) => {
      try {
const AUTH_TOKEN = getAuthToken();

    const response = await fetch(`${API_BASE_URL}/Users/${userId}`, {
      method: "GET",
      headers: {
        accept: "*/*",
        Authorization: `Bearer ${AUTH_TOKEN}`,
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data: User = await response.json()
    return data
  } catch (error: any) {
    return rejectWithValue(error.message || "Failed to fetch user")
  }
})

export const createUser = createAsyncThunk(
  "users/createUser",
  async (userData: CreateUserRequest, { rejectWithValue }) => {
        try {
const AUTH_TOKEN = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/Users`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data: User = await response.json()
      return data
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to create user")
    }
  },
)

export const updateUser = createAsyncThunk(
  "users/updateUser",
  async ({ id, userData }: { id: number; userData: UpdateUserRequest }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/Users/${id}`, {
        method: "PUT",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(userData),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const text = await response.text()
      const data = text ? JSON.parse(text) : { ...userData, userID: id }
      return data
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to update user")
    }
  },
)

export const deleteUser = createAsyncThunk("users/deleteUser", async (userId: number, { rejectWithValue }) => {
      try {
const AUTH_TOKEN = getAuthToken();

    const response = await fetch(`${API_BASE_URL}/Users/${userId}`, {
      method: "DELETE",
      headers: {
        accept: "*/*",
        Authorization: `Bearer ${AUTH_TOKEN}`,
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    return userId
  } catch (error: any) {
    return rejectWithValue(error.message || "Failed to delete user")
  }
})

export const changePassword = createAsyncThunk(
  "users/changePassword",
  async ({ userId, passwordData }: { userId: number; passwordData: ChangePasswordRequest }, { rejectWithValue }) => {
        try {
const AUTH_TOKEN = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/Users/${userId}/change-password`, {
        method: "PUT",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(passwordData),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return userId
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to change password")
    }
  },
)

export const assignRole = createAsyncThunk(
  "users/assignRole",
  async (roleData: AssignRoleRequest, { rejectWithValue }) => {
        try {
const AUTH_TOKEN = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/Users/assign-role`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(roleData),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return roleData
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to assign role")
    }
  },
)

export const removeRole = createAsyncThunk(
  "users/removeRole",
  async (roleData: AssignRoleRequest, { rejectWithValue }) => {
        try {
const AUTH_TOKEN = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/Users/remove-role`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(roleData),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return roleData
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to remove role")
    }
  },
)

/** GET /api/Users/{id}/roles — list roles currently assigned to a user */
export const getUserRoles = createAsyncThunk(
  "users/getUserRoles",
  async (userId: number, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/${userId}/roles`, {
        method: "GET",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return await response.json()
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch user roles")
    }
  },
)

/** POST /api/Users/revoke-role — revoke a role from a user */
export const revokeRole = createAsyncThunk(
  "users/revokeRole",
  async (roleData: { userId: number; roleId: number }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/revoke-role`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(roleData),
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return roleData
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to revoke role")
    }
  },
)

/** GET /api/Users/{id}/permissions — list effective permissions for a user */
export const getUserPermissions = createAsyncThunk(
  "users/getUserPermissions",
  async (userId: number, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/${userId}/permissions`, {
        method: "GET",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return await response.json()
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch user permissions")
    }
  },
)

/** POST /api/Users/assign-permission — assign a permission to a user */
export const assignUserPermission = createAsyncThunk(
  "users/assignUserPermission",
  async (data: { userId: number; permissionId: number }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/assign-permission`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return data
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to assign permission")
    }
  },
)

/** POST /api/Users/revoke-permission — revoke a permission from a user */
export const revokePermission = createAsyncThunk(
  "users/revokePermission",
  async (data: { userId: number; permissionId: number }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/revoke-permission`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return data
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to revoke permission")
    }
  },
)

/** POST /api/Users/{id}/activate — activate a user */
export const activateUser = createAsyncThunk(
  "users/activateUser",
  async (userId: number, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/${userId}/activate`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return userId
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to activate user")
    }
  },
)

/** POST /api/Users/{id}/deactivate — deactivate a user */
export const deactivateUser = createAsyncThunk(
  "users/deactivateUser",
  async (userId: number, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/Users/${userId}/deactivate`, {
        method: "POST",
        headers: {
          accept: "*/*",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
      })
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      return userId
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to deactivate user")
    }
  },
)

const initialState: UserState = {
  users: [],
  totalUsers: 0,
  loading: {
    getAllUsers: false,
    getUserById: false,
    createUser: false,
    updateUser: false,
    deleteUser: false,
    changePassword: false,
    assignRole: false,
    removeRole: false,
    getUserRoles: false,
    revokeRole: false,
    getUserPermissions: false,
    assignUserPermission: false,
    revokePermission: false,
    activateUser: false,
    deactivateUser: false,
  },
  success: {
    createUser: false,
    updateUser: false,
    deleteUser: false,
    changePassword: false,
    assignRole: false,
    removeRole: false,
  },
  error: {
    getAllUsers: null,
    getUserById: null,
    createUser: null,
    updateUser: null,
    deleteUser: null,
    changePassword: null,
    assignRole: null,
    removeRole: null,
  },
}

const userSlice = createSlice({
  name: "users",
  initialState,
  reducers: {
    clearMessages: (state) => {
      state.success = {
        createUser: false,
        updateUser: false,
        deleteUser: false,
        changePassword: false,
        assignRole: false,
        removeRole: false,
      }
      state.error = {
        getAllUsers: null,
        getUserById: null,
        createUser: null,
        updateUser: null,
        deleteUser: null,
        changePassword: null,
        assignRole: null,
        removeRole: null,
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Get all users
      .addCase(getAllUsers.pending, (state) => {
        state.loading.getAllUsers = true
        state.error.getAllUsers = null
      })
      .addCase(getAllUsers.fulfilled, (state, action) => {
        state.loading.getAllUsers = false
        const payload = action.payload as any

        // Handle: plain array  |  { items, total }  |  { data, total }  |  { users, total }
        if (Array.isArray(payload)) {
          state.users = payload
          state.totalUsers = payload.length
        } else if (Array.isArray(payload?.items)) {
          state.users = payload.items
          state.totalUsers = payload.total ?? payload.items.length
        } else if (Array.isArray(payload?.data)) {
          state.users = payload.data
          state.totalUsers = payload.total ?? payload.data.length
        } else if (Array.isArray(payload?.users)) {
          state.users = payload.users
          state.totalUsers = payload.total ?? payload.users.length
        } else {
          state.users = []
          state.totalUsers = 0
        }
      })
      .addCase(getAllUsers.rejected, (state, action) => {
        state.loading.getAllUsers = false
        state.error.getAllUsers = action.payload as string
      })

      // Get user by ID
      .addCase(getUserById.pending, (state) => {
        state.loading.getUserById = true
        state.error.getUserById = null
      })
      .addCase(getUserById.fulfilled, (state, action: PayloadAction<User>) => {
        state.loading.getUserById = false
        // Update user in the list if it exists
        const index = state.users.findIndex((u) => u.userID === action.payload.userID)
        if (index !== -1) {
          state.users[index] = action.payload
        }
      })
      .addCase(getUserById.rejected, (state, action) => {
        state.loading.getUserById = false
        state.error.getUserById = action.payload as string
      })

      // Create user
      .addCase(createUser.pending, (state) => {
        state.loading.createUser = true
        state.error.createUser = null
        state.success.createUser = false
      })
      .addCase(createUser.fulfilled, (state, action: PayloadAction<User>) => {
        state.loading.createUser = false
        state.success.createUser = true
        state.users.unshift(action.payload)
        state.totalUsers += 1
      })
      .addCase(createUser.rejected, (state, action) => {
        state.loading.createUser = false
        state.error.createUser = action.payload as string
      })

      // Update user
      .addCase(updateUser.pending, (state) => {
        state.loading.updateUser = true
        state.error.updateUser = null
        state.success.updateUser = false
      })
      .addCase(updateUser.fulfilled, (state, action: PayloadAction<User>) => {
        state.loading.updateUser = false
        state.success.updateUser = true
        const index = state.users.findIndex((u) => u.userID === action.payload.userID)
        if (index !== -1) {
          state.users[index] = action.payload
        }
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.loading.updateUser = false
        state.error.updateUser = action.payload as string
      })

      // Delete user
      .addCase(deleteUser.pending, (state) => {
        state.loading.deleteUser = true
        state.error.deleteUser = null
        state.success.deleteUser = false
      })
      .addCase(deleteUser.fulfilled, (state, action: PayloadAction<number>) => {
        state.loading.deleteUser = false
        state.success.deleteUser = true
        state.users = state.users.filter((u) => u.userID !== action.payload)
        state.totalUsers -= 1
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.loading.deleteUser = false
        state.error.deleteUser = action.payload as string
      })

      // Change password
      .addCase(changePassword.pending, (state) => {
        state.loading.changePassword = true
        state.error.changePassword = null
        state.success.changePassword = false
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.loading.changePassword = false
        state.success.changePassword = true
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.loading.changePassword = false
        state.error.changePassword = action.payload as string
      })

      // Assign role
      .addCase(assignRole.pending, (state) => {
        state.loading.assignRole = true
        state.error.assignRole = null
        state.success.assignRole = false
      })
      .addCase(assignRole.fulfilled, (state) => {
        state.loading.assignRole = false
        state.success.assignRole = true
      })
      .addCase(assignRole.rejected, (state, action) => {
        state.loading.assignRole = false
        state.error.assignRole = action.payload as string
      })

      // Remove role
      .addCase(removeRole.pending, (state) => {
        state.loading.removeRole = true
        state.error.removeRole = null
        state.success.removeRole = false
      })
      .addCase(removeRole.fulfilled, (state) => {
        state.loading.removeRole = false
        state.success.removeRole = true
      })
      .addCase(removeRole.rejected, (state, action) => {
        state.loading.removeRole = false
        state.error.removeRole = action.payload as string
      })

      // Get user roles
      .addCase(getUserRoles.pending, (state) => {
        state.loading.getUserRoles = true
      })
      .addCase(getUserRoles.fulfilled, (state) => {
        state.loading.getUserRoles = false
      })
      .addCase(getUserRoles.rejected, (state) => {
        state.loading.getUserRoles = false
      })

      // Revoke role
      .addCase(revokeRole.pending, (state) => {
        state.loading.revokeRole = true
        state.error.revokeRole = null
      })
      .addCase(revokeRole.fulfilled, (state) => {
        state.loading.revokeRole = false
      })
      .addCase(revokeRole.rejected, (state, action) => {
        state.loading.revokeRole = false
        state.error.revokeRole = action.payload as string
      })

      // Get user permissions
      .addCase(getUserPermissions.pending, (state) => {
        state.loading.getUserPermissions = true
      })
      .addCase(getUserPermissions.fulfilled, (state) => {
        state.loading.getUserPermissions = false
      })
      .addCase(getUserPermissions.rejected, (state) => {
        state.loading.getUserPermissions = false
      })

      // Assign user permission
      .addCase(assignUserPermission.pending, (state) => {
        state.loading.assignUserPermission = true
      })
      .addCase(assignUserPermission.fulfilled, (state) => {
        state.loading.assignUserPermission = false
      })
      .addCase(assignUserPermission.rejected, (state) => {
        state.loading.assignUserPermission = false
      })

      // Revoke user permission
      .addCase(revokePermission.pending, (state) => {
        state.loading.revokePermission = true
      })
      .addCase(revokePermission.fulfilled, (state) => {
        state.loading.revokePermission = false
      })
      .addCase(revokePermission.rejected, (state) => {
        state.loading.revokePermission = false
      })

      // Activate user
      .addCase(activateUser.pending, (state) => {
        state.loading.activateUser = true
      })
      .addCase(activateUser.fulfilled, (state, action) => {
        state.loading.activateUser = false
        const idx = state.users.findIndex((u) => u.userID === action.payload)
        if (idx !== -1) state.users[idx] = { ...state.users[idx], active: 1 }
      })
      .addCase(activateUser.rejected, (state) => {
        state.loading.activateUser = false
      })

      // Deactivate user
      .addCase(deactivateUser.pending, (state) => {
        state.loading.deactivateUser = true
      })
      .addCase(deactivateUser.fulfilled, (state, action) => {
        state.loading.deactivateUser = false
        const idx = state.users.findIndex((u) => u.userID === action.payload)
        if (idx !== -1) state.users[idx] = { ...state.users[idx], active: 0 }
      })
      .addCase(deactivateUser.rejected, (state) => {
        state.loading.deactivateUser = false
      })
  },
})

export const { clearMessages } = userSlice.actions

export const selectUsers = (state: RootState) => state.users

export default userSlice.reducer
