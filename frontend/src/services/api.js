// import axios from "axios";

// const API = axios.create({
//   baseURL: process.env.REACT_APP_API_URL || "/api",
//   withCredentials: true,
// });

// API.interceptors.request.use((c) => {
//   const t = localStorage.getItem("accessToken");
//   if (t) c.headers.Authorization = "Bearer " + t;
//   return c;
// });

// let isRefreshing = false,
//   queue = [];
// const processQ = (err, token) => {
//   queue.forEach((p) => (err ? p.reject(err) : p.resolve(token)));
//   queue = [];
// };

// API.interceptors.response.use(
//   (r) => r,
//   async (err) => {
//     const orig = err.config;
//     if (
//       err.response?.status === 401 &&
//       err.response?.data?.code === "TOKEN_EXPIRED" &&
//       !orig._retry
//     ) {
//       if (isRefreshing)
//         return new Promise((res, rej) =>
//           queue.push({ resolve: res, reject: rej }),
//         ).then((t) => {
//           orig.headers.Authorization = "Bearer " + t;
//           return API(orig);
//         });
//       orig._retry = true;
//       isRefreshing = true;
//       try {
//         const { data } = await API.post("/auth/refresh");
//         localStorage.setItem("accessToken", data.accessToken);
//         processQ(null, data.accessToken);
//         orig.headers.Authorization = "Bearer " + data.accessToken;
//         return API(orig);
//       } catch (e) {
//         processQ(e);
//         localStorage.removeItem("accessToken");
//         window.location.href = "/login";
//         return Promise.reject(e);
//       } finally {
//         isRefreshing = false;
//       }
//     }
//     return Promise.reject(err);
//   },
// );

// export const authAPI = {
//   registerEmployer: (d) => API.post("/auth/employer/register", d),
//   loginEmployer: (d) => API.post("/auth/employer/login", d),
//   registerEmployee: (d) => API.post("/auth/employee/register", d),
//   loginEmployee: (d) => API.post("/auth/employee/login", d),
//   logout: () => API.post("/auth/logout"),
//   getMe: () => API.get("/auth/me"),
// };

// export const jobsAPI = {
//   getJobs: (p) => API.get("/jobs", { params: p }),
//   getJob: (id) => API.get("/jobs/" + id),
//   getMyJobs: (p) => API.get("/jobs/employer/my-jobs", { params: p }),
//   getAnalytics: () => API.get("/jobs/employer/analytics"),
//   createJob: (d) => API.post("/jobs", d),
//   updateJob: (id, d) => API.put("/jobs/" + id, d),
//   deleteJob: (id) => API.delete("/jobs/" + id),
//   toggleStatus: (id) => API.patch("/jobs/" + id + "/toggle-status"),
//   getRecommendations: () => API.get("/jobs/employee/recommendations"),
// };

// export const applicationsAPI = {
//   apply: (jobId, d) => API.post("/applications/apply/" + jobId, d),
//   checkApplied: (jobId) => API.get("/applications/check-applied/" + jobId),
//   getMyApplications: (p) =>
//     API.get("/applications/my-applications", { params: p }),
//   getJobApplications: (jobId, p) =>
//     API.get("/applications/job/" + jobId, { params: p }),
//   getEmployerApplications: (p) =>
//     API.get("/applications/employer/all", { params: p }),
//   updateStatus: (id, d) => API.patch("/applications/" + id + "/status", d),
//   getApplication: (id) => API.get("/applications/" + id),
// };

// export const employerAPI = {
//   getProfile: () => API.get("/employer/profile"),
//   updateProfile: (d) => API.put("/employer/profile", d),
//   changePassword: (d) => API.put("/employer/change-password", d),
// };

// export const employeeAPI = {
//   getProfile: () => API.get("/employee/profile"),
//   updateProfile: (d) => API.put("/employee/profile", d),
//   uploadResume: (d) => API.post("/employee/resume", d),
//   saveJob: (id) => API.post("/employee/saved-jobs/" + id),
//   getSavedJobs: () => API.get("/employee/saved-jobs"),
//   changePassword: (d) => API.put("/employee/change-password", d),
// };

// export const notificationsAPI = {
//   getAll: (p) => API.get("/notifications", { params: p }),
//   markRead: (id) => API.patch("/notifications/" + id + "/read"),
//   markAllRead: () => API.patch("/notifications/mark-all-read"),
//   delete: (id) => API.delete("/notifications/" + id),
// };

// export const resumeAPI = { analyze: (d) => API.post("/resume/analyze", d) };
// export default API;




import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "/api",
  withCredentials: true,
});

// ======================
// REQUEST INTERCEPTOR
// ======================

API.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      config.headers.Authorization = "Bearer " + accessToken;
    }

    return config;
  },

  (error) => {
    return Promise.reject(error);
  },
);

// ======================
// TOKEN REFRESH LOGIC
// ======================

let isRefreshing = false;

let failedQueue = [];

// Process pending requests
const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

// ======================
// RESPONSE INTERCEPTOR
// ======================

API.interceptors.response.use(
  // SUCCESS RESPONSE
  (response) => response,

  // ERROR RESPONSE
  async (error) => {
    const originalRequest = error.config;

    // ======================
    // CHECK AUTH ROUTES
    // ======================

    const isAuthRoute =
      originalRequest?.url?.includes("/auth/employer/login") ||
      originalRequest?.url?.includes("/auth/employee/login") ||
      originalRequest?.url?.includes("/auth/employer/register") ||
      originalRequest?.url?.includes("/auth/employee/register") ||
      originalRequest?.url?.includes("/auth/refresh");

    // ======================
    // TOKEN EXPIRED HANDLING
    // ======================

    if (
      error.response?.status === 401 &&
      error.response?.data?.code === "TOKEN_EXPIRED" &&
      !originalRequest._retry &&
      !isAuthRoute
    ) {
      // ======================
      // WAIT IF REFRESHING
      // ======================

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve,
            reject,
          });
        }).then((token) => {
          originalRequest.headers.Authorization = "Bearer " + token;

          return API(originalRequest);
        });
      }

      originalRequest._retry = true;

      isRefreshing = true;

      try {
        // ======================
        // REFRESH TOKEN REQUEST
        // ======================

        const { data } = await API.post("/auth/refresh");

        const newAccessToken = data.accessToken;

        // SAVE NEW TOKEN
        localStorage.setItem("accessToken", newAccessToken);

        // PROCESS QUEUED REQUESTS
        processQueue(null, newAccessToken);

        // RETRY ORIGINAL REQUEST
        originalRequest.headers.Authorization = "Bearer " + newAccessToken;

        return API(originalRequest);
      } catch (refreshError) {
        // CLEAR EVERYTHING
        processQueue(refreshError, null);

        localStorage.removeItem("accessToken");

        // REDIRECT TO LOGIN
        window.location.href = "/login";

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // ======================
    // NETWORK / SERVER ERROR
    // ======================

    if (!error.response) {
      console.error("Server connection failed");
    }

    return Promise.reject(error);
  },
);

// ======================
// AUTH APIs
// ======================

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

export default API;