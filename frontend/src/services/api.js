import axios from "axios";
import { getToken, setToken, clearSession, sessionRevision } from './session';

export const API_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const options = { baseURL: API_URL, withCredentials: true, timeout: 90000 };
const API = axios.create(options);
// Separate client: refresh must never intercept its own failures.
const refreshClient = axios.create(options);
let refreshPromise = null;
let refreshRevision = -1;
export function refreshAccessToken() {
  const revision = sessionRevision();
  if (refreshPromise && refreshRevision === revision) return refreshPromise;
  refreshRevision = revision;
  const request = refreshClient.post('/auth/refresh').then(({ data }) => {
    if (revision !== sessionRevision()) throw new Error('Session changed');
    setToken(data.accessToken);
    return data.accessToken;
  }).catch(error => {
    if (revision === sessionRevision() && (error.response?.status === 401 || error.response?.status === 403)) clearSession();
    throw error;
  }).finally(() => { if (refreshPromise === request) refreshPromise = null; });
  refreshPromise = request;
  return request;
}
API.interceptors.request.use(config => {
  const token = getToken();
  config._sessionRevision = sessionRevision();
  config._sentToken = token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
API.interceptors.response.use(response => response, async error => {
  const request = error.config;
  const status = error.response?.status;
  if (!request || status !== 401 || /\/auth\/(?:[^/]+\/)?(?:login|register|refresh)$/.test(request.url || '')) throw error;
  if (request._sessionRevision !== sessionRevision()) throw error;
  if (request._retry) { if (getToken()) clearSession(); throw error; }
  if (error.response?.data?.code !== 'TOKEN_EXPIRED') {
    if (getToken()) clearSession();
    throw error;
  }
  request._retry = true;
  const current = getToken();
  const token = current && current !== request._sentToken ? current : await refreshAccessToken();
  if (request._sessionRevision !== sessionRevision()) throw error;
  request.headers.Authorization = `Bearer ${token}`;
  return API(request);
});

export const authAPI = {
  registerEmployer: (data) => API.post("/auth/employer/register", data),

  loginEmployer: (data) => API.post("/auth/employer/login", data),

  registerEmployee: (data) => API.post("/auth/employee/register", data),

  loginEmployee: (data) => API.post("/auth/employee/login", data),

  logout: () => API.post("/auth/logout"),

  getMe: () => API.get("/auth/me"),
};

// ======================
// JOB APIs
// ======================

export const jobsAPI = {
  getJobs: (params) =>
    API.get("/jobs", {
      params,
    }),

  getJob: (id) => API.get("/jobs/" + id),

  getMyJobs: (params) => API.get("/jobs/employer/my-jobs", { params }),

  getAnalytics: () => API.get("/jobs/employer/analytics"),

  createJob: (data) => API.post("/jobs", data),

  updateJob: (id, data) => API.put("/jobs/" + id, data),

  deleteJob: (id) => API.delete("/jobs/" + id),

  toggleStatus: (id) => API.patch("/jobs/" + id + "/toggle-status"),

  getRecommendations: () => API.get("/jobs/employee/recommendations"),
};

// ======================
// APPLICATION APIs
// ======================

export const applicationsAPI = {
  apply: (jobId, data) => API.post("/applications/apply/" + jobId, data),

  checkApplied: (jobId) => API.get("/applications/check-applied/" + jobId),

  getMyApplications: (params) =>
    API.get("/applications/my-applications", { params }),

  getJobApplications: (jobId, params) =>
    API.get("/applications/job/" + jobId, { params }),

  getEmployerApplications: (params) =>
    API.get("/applications/employer/all", { params }),

  updateStatus: (id, data) =>
    API.patch("/applications/" + id + "/status", data),

  getApplication: (id) => API.get("/applications/" + id),
};

// ======================
// EMPLOYER APIs
// ======================

export const employerAPI = {
  getProfile: () => API.get("/employer/profile"),

  updateProfile: (data) => API.put("/employer/profile", data),

  changePassword: (data) => API.put("/employer/change-password", data),
};

// ======================
// EMPLOYEE APIs
// ======================

export const employeeAPI = {
  getProfile: () => API.get("/employee/profile"),

  updateProfile: (data) => API.put("/employee/profile", data),

  uploadResume: (data) => API.post("/employee/resume", data),

  saveJob: (id) => API.post("/employee/saved-jobs/" + id),

  getSavedJobs: () => API.get("/employee/saved-jobs"),

  changePassword: (data) => API.put("/employee/change-password", data),
};

// ======================
// NOTIFICATION APIs
// ======================

export const notificationsAPI = {
  getAll: (params) => API.get("/notifications", { params }),

  markRead: (id) => API.patch("/notifications/" + id + "/read"),

  markAllRead: () => API.patch("/notifications/mark-all-read"),

  delete: (id) => API.delete("/notifications/" + id),
};

// ======================
// RESUME APIs
// ======================

export const resumeAPI = {
  analyze: (data) => API.post("/resume/analyze", data),
};

export async function getAllMyApplications() {
  const first = await applicationsAPI.getMyApplications({ page: 1, limit: 100 });
  const all = new Map(first.data.applications.map(a => [a._id, a]));
  for (let page = 2; page <= first.data.pagination.pages; page++) {
    const { data } = await applicationsAPI.getMyApplications({ page, limit: 100 });
    data.applications.forEach(a => all.set(a._id, a));
  }
  return [...all.values()];
}
export default API;