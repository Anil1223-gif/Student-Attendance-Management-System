import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { authAPI } from "../../services/api";

interface User {
  _id: string;
  name: string;
  email: string;
  userRole: string;
  specificRole?: string;
  profileImage?: string;
  // Admin fields
  schoolName?: string;
  schoolEmail?: string;
  schoolAddress?: string;
  timezone?: string;
  isMainAdmin?: boolean;
  // Teacher fields
  education?: string;
  yearsOfExperience?: number;
  department?: string;
  salary?: number;
  currency?: string;
  // Student fields
  class?: string;
  section?: string;
  rollNumber?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  admissionDate?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
}

interface AuthState {
  user: User | null;
  token: string | null;
  userType: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  userType: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

// Async Thunks
export const registerAdmin = createAsyncThunk(
  "auth/registerAdmin",
  async (data: any, { rejectWithValue }) => {
    try {
      console.log("🔵 Calling registerAdmin...");
      const response = await authAPI.registerAdmin(data);
      console.log("✅ registerAdmin response:", response);
      return response;
    } catch (error: any) {
      console.error("❌ registerAdmin error:", error);
      return rejectWithValue(
        error.response?.data?.message || "Registration failed"
      );
    }
  }
);

export const registerTeacher = createAsyncThunk(
  "auth/registerTeacher",
  async (data: any, { rejectWithValue }) => {
    try {
      console.log("🔵 Calling registerTeacher...");
      const response = await authAPI.registerTeacher(data);
      console.log("✅ registerTeacher response:", response);
      return response;
    } catch (error: any) {
      console.error("❌ registerTeacher error:", error);
      return rejectWithValue(
        error.response?.data?.message || "Registration failed"
      );
    }
  }
);

export const registerStudent = createAsyncThunk(
  "auth/registerStudent",
  async (data: any, { rejectWithValue }) => {
    try {
      console.log("🔵 Calling registerStudent...");
      const response = await authAPI.registerStudent(data);
      console.log("✅ registerStudent response:", response);
      return response;
    } catch (error: any) {
      console.error("❌ registerStudent error:", error);
      return rejectWithValue(
        error.response?.data?.message || "Registration failed"
      );
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/login",
  async (
    { email, password }: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      console.log("🔵 Calling loginUser...", email);
      const response = await authAPI.login(email, password);
      console.log("✅ loginUser full response:", response);
      console.log("✅ loginUser response.data:", response.data);

      return response.data || response;
    } catch (error: any) {
      console.error("❌ loginUser full error:", error);
      console.error("❌ loginUser error.response:", error.response);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Login failed";

      console.error("❌ Returning error:", errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

export const getCurrentUser = createAsyncThunk(
  "auth/getMe",
  async (_, { rejectWithValue }) => {
    try {
      console.log("🔵 Calling getCurrentUser...");
      const response = await authAPI.getMe();
      console.log("✅ getCurrentUser response:", response);
      return response;
    } catch (error: any) {
      console.error("❌ getCurrentUser error:", error);
      return rejectWithValue(
        error.response?.data?.message || "Failed to get user"
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.userType = null;
      state.isAuthenticated = false;
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("loggedInUser");
      }
    },
    clearError: (state) => {
      state.error = null;
    },
    setCredentials: (
      state,
      action: PayloadAction<{ user: User; token: string; userType: string }>
    ) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.userType = action.payload.userType;
      state.isAuthenticated = true;
      if (typeof window !== "undefined") {
        localStorage.setItem("token", action.payload.token);
        localStorage.setItem(
          "loggedInUser",
          JSON.stringify({
            ...action.payload.user,
            userType: action.payload.userType,
          })
        );
      }
    },
  },
  extraReducers: (builder) => {
    // Register Admin
    builder
      .addCase(registerAdmin.pending, (state) => {
        console.log("⏳ registerAdmin pending");
        state.loading = true;
        state.error = null;
      })
      .addCase(registerAdmin.fulfilled, (state, action) => {
        console.log("✅ registerAdmin fulfilled:", action.payload);
        state.loading = false;
        const responseData = action.payload.data || action.payload;
        state.user = responseData.user;
        state.token = responseData.token;
        state.userType = "admin";
        state.isAuthenticated = true;

        if (typeof window !== "undefined") {
          localStorage.setItem("token", responseData.token);
          localStorage.setItem(
            "loggedInUser",
            JSON.stringify({ ...responseData.user, userType: "admin" })
          );
        }
      })
      .addCase(registerAdmin.rejected, (state, action) => {
        console.error("❌ registerAdmin rejected:", action.payload);
        state.loading = false;
        state.error = action.payload as string;
      });

    // Register Teacher
    builder
      .addCase(registerTeacher.pending, (state) => {
        console.log("⏳ registerTeacher pending");
        state.loading = true;
        state.error = null;
      })
      .addCase(registerTeacher.fulfilled, (state, action) => {
        console.log("✅ registerTeacher fulfilled:", action.payload);
        state.loading = false;
        const responseData = action.payload.data || action.payload;
        state.user = responseData.user;
        state.token = responseData.token;
        state.userType = "teacher";
        state.isAuthenticated = true;
        if (typeof window !== "undefined") {
          localStorage.setItem("token", responseData.token);
          localStorage.setItem(
            "loggedInUser",
            JSON.stringify({ ...responseData.user, userType: "teacher" })
          );
        }
      })
      .addCase(registerTeacher.rejected, (state, action) => {
        console.error("❌ registerTeacher rejected:", action.payload);
        state.loading = false;
        state.error = action.payload as string;
      });

    // Register Student
    builder
      .addCase(registerStudent.pending, (state) => {
        console.log("⏳ registerStudent pending");
        state.loading = true;
        state.error = null;
      })
      .addCase(registerStudent.fulfilled, (state, action) => {
        console.log("✅ registerStudent fulfilled:", action.payload);
        state.loading = false;
        const responseData = action.payload.data || action.payload;
        state.user = responseData.user;
        state.token = responseData.token;
        state.userType = "student";
        state.isAuthenticated = true;
        if (typeof window !== "undefined") {
          localStorage.setItem("token", responseData.token);
          localStorage.setItem(
            "loggedInUser",
            JSON.stringify({ ...responseData.user, userType: "student" })
          );
        }
      })
      .addCase(registerStudent.rejected, (state, action) => {
        console.error("❌ registerStudent rejected:", action.payload);
        state.loading = false;
        state.error = action.payload as string;
      });

    // Login
    builder
      .addCase(loginUser.pending, (state) => {
        console.log("⏳ login pending");
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        console.log("✅ login fulfilled:", action.payload);
        state.loading = false;
        const responseData = action.payload.data || action.payload;
        state.user = responseData.user;
        state.token = responseData.token;
        state.userType = responseData.userType;
        state.isAuthenticated = true;
        if (typeof window !== "undefined") {
          localStorage.setItem("token", responseData.token);
          localStorage.setItem(
            "loggedInUser",
            JSON.stringify({
              ...responseData.user,
              userType: responseData.userType,
            })
          );
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        console.error("❌ login rejected:", action.payload);
        state.loading = false;
        state.error = action.payload as string;
      });

    // Get Current User
    builder
      .addCase(getCurrentUser.pending, (state) => {
        console.log("⏳ getCurrentUser pending");
        state.loading = true;
      })
      .addCase(getCurrentUser.fulfilled, (state, action) => {
        console.log("✅ getCurrentUser fulfilled:", action.payload);
        state.loading = false;
        const responseData = action.payload.data || action.payload;
        state.user = responseData.user;
        state.isAuthenticated = true;
      })
      .addCase(getCurrentUser.rejected, (state, action) => {
        console.error("❌ getCurrentUser rejected:", action.payload);
        state.loading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
      });
  },
});

export const { logout, clearError, setCredentials } = authSlice.actions;

export default authSlice.reducer;
