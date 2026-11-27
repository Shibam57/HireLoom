import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { authAPI } from "../../services/api";
import { connectSocket, disconnectSocket } from "../../services/socket";

export const loginUser = createAsyncThunk(
  "auth/login",
  async ({ role, data }, { rejectWithValue }) => {
    try {
      const res = await (role === "employer"
        ? authAPI.loginEmployer(data)
        : authAPI.loginEmployee(data));
      localStorage.setItem("accessToken", res.data.accessToken);
      return res.data;
    } catch (e) {
      return rejectWithValue(e.response?.data?.message || "Login failed");
    }
  },
);

export const registerUser = createAsyncThunk(
  "auth/register",
  async ({ role, data }, { rejectWithValue }) => {
    try {
      const res = await (role === "employer"
        ? authAPI.registerEmployer(data)
        : authAPI.registerEmployee(data));
      localStorage.setItem("accessToken", res.data.accessToken);
      return res.data;
    } catch (e) {
      return rejectWithValue(
        e.response?.data?.message || "Registration failed",
      );
    }
  },
);

export const getMe = createAsyncThunk(
  "auth/getMe",
  async (_, { rejectWithValue }) => {
    try {
      const res = await authAPI.getMe();
      return res.data;
    } catch (e) {
      return rejectWithValue(e.response?.data?.message);
    }
  },
);

export const logoutUser = createAsyncThunk("auth/logout", async () => {
  try {
    await authAPI.logout();
  } catch {}
  localStorage.removeItem("accessToken");
  disconnectSocket();
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    role: null,
    isAuthenticated: false,
    loading: false,
    error: null,
    initialized: false,
  },
  reducers: {
    clearError: (s) => {
      s.error = null;
    },
    setUser: (s, a) => {
      s.user = a.payload.user;
      s.role = a.payload.role;
      s.isAuthenticated = true;
    },
  },
  extraReducers: (b) => {
    const handleAuth = (s, a) => {
      s.loading = false;
      s.user = a.payload.user;
      s.role = a.payload.role;
      s.isAuthenticated = true;
      s.error = null;
      if (a.payload.user) connectSocket(a.payload.user._id, a.payload.role);
    };
    b.addCase(loginUser.pending, (s) => {
      s.loading = true;
      s.error = null;
    })
      .addCase(loginUser.fulfilled, handleAuth)
      .addCase(loginUser.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload;
      })
      .addCase(registerUser.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(registerUser.fulfilled, handleAuth)
      .addCase(registerUser.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload;
      })
      .addCase(getMe.pending, (s) => {
        s.loading = true;
      })
      .addCase(getMe.fulfilled, (s, a) => {
        s.loading = false;
        s.user = a.payload.user;
        s.role = a.payload.role;
        s.isAuthenticated = true;
        s.initialized = true;
        if (a.payload.user) connectSocket(a.payload.user._id, a.payload.role);
      })
      .addCase(getMe.rejected, (s) => {
        s.loading = false;
        s.initialized = true;
        s.role = null;
        s.user = null;
        s.isAuthenticated = false;
      })
      .addCase(logoutUser.fulfilled, (s) => {
        s.user = null;
        s.role = null;
        s.isAuthenticated = false;
      });
  },
});
export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
