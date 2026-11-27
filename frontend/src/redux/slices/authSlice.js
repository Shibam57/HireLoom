import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../../services/api';
import { connectSocket, disconnectSocket } from '../../services/socket';
import { getToken, startSession, clearSession } from '../../services/session';

const authenticate = (type, employer, employee) => createAsyncThunk(`auth/${type}`, async ({ role, data }, { rejectWithValue }) => {
  try {
    const res = await (role === 'employer' ? employer(data) : employee(data));
    disconnectSocket();
    startSession(res.data.accessToken);
    connectSocket();
    return res.data;
  } catch (e) { return rejectWithValue(e.response?.data?.message || `${type === 'login' ? 'Login' : 'Registration'} failed. Check your connection and try again.`); }
});
export const loginUser = authenticate('login', authAPI.loginEmployer, authAPI.loginEmployee);
export const registerUser = authenticate('register', authAPI.registerEmployer, authAPI.registerEmployee);
export const getMe = createAsyncThunk('auth/getMe', async (_, { rejectWithValue }) => {
  if (!getToken()) return rejectWithValue(null);
  try {
    const { data } = await authAPI.getMe();
    connectSocket();
    return data;
  } catch (e) { return rejectWithValue(e.response?.data?.message || 'Unable to restore session. Try again.'); }
});
export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try { await authAPI.logout(); return true; }
  catch { return false; }
  finally { disconnectSocket(); clearSession(); }
});
const initialState = { user: null, role: null, isAuthenticated: false, loading: false, error: null, initialized: false };
const authSlice = createSlice({
  name: 'auth', initialState,
  reducers: {
    clearError: s => { s.error = null; },
    setUser: (s, a) => { if (s.isAuthenticated && s.role === a.payload.role) s.user = a.payload.user; },
    sessionEnded: s => { Object.assign(s, initialState, { initialized: true }); },
  },
  extraReducers: b => {
    const pending = s => { s.loading = true; s.error = null; };
    const authenticated = (s, a) => { Object.assign(s, { loading: false, user: a.payload.user, role: a.payload.role, isAuthenticated: true, initialized: true, error: null }); };
    const failed = (s, a) => { s.loading = false; s.error = a.payload || null; };
    b.addCase(loginUser.pending, pending).addCase(loginUser.fulfilled, authenticated).addCase(loginUser.rejected, failed)
      .addCase(registerUser.pending, pending).addCase(registerUser.fulfilled, authenticated).addCase(registerUser.rejected, failed)
      .addCase(getMe.pending, pending).addCase(getMe.fulfilled, authenticated)
      .addCase(getMe.rejected, (s, a) => { Object.assign(s, initialState, { initialized: true, error: a.payload || null }); })
      .addCase(logoutUser.pending, pending)
      .addCase(logoutUser.fulfilled, s => { Object.assign(s, initialState, { initialized: true }); });
  }
});
export const { clearError, setUser, sessionEnded } = authSlice.actions;
export default authSlice.reducer;
