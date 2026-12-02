# Job Platform Backend — repaired edition

Express REST API, Mongoose/MongoDB, JWT authentication, Socket.IO notifications, Cloudinary uploads and optional AI-assisted matching. Existing API prefixes and route names are retained.


## API reference

Protected requests use `Authorization: Bearer <accessToken>`. Send JSON unless an endpoint accepts multipart form data. Login/register return `accessToken`, `user`, `role`; refresh returns a new access token. Use `credentials: 'include'` with fetch (or `withCredentials: true` with Axios) for auth calls. Cookies are HTTP-only. In production use HTTPS and configure `CLIENT_URL` with exact permitted origins. If deployed on separate sites, use `COOKIE_SAME_SITE=none` with HTTPS; do not bypass the origin checks. Set `TRUST_PROXY` only to the actual trusted proxy hop count.

| Method | Endpoint | Authorization |
|---|---|---|
| POST | /api/auth/employer/register | Public; optional multipart `companyLogo` |
| POST | /api/auth/employer/login | Public |
| POST | /api/auth/employee/register | Public |
| POST | /api/auth/employee/login | Public |
| POST | /api/auth/refresh | Refresh cookie |
| POST | /api/auth/logout | Either role |
| GET | /api/auth/me | Either role |
| GET, PUT | /api/employer/profile | Employer; optional `profileImage` |
| PUT | /api/employer/change-password | Employer |
| DELETE | /api/employer/account | Employer |
| GET, PUT | /api/employee/profile | Employee; optional `profileImage` |
| POST | /api/employee/resume | Employee; multipart `resume` |
| GET | /api/employee/saved-jobs | Employee |
| POST | /api/employee/saved-jobs/:jobId | Employee; toggles saved state |
| PUT | /api/employee/change-password | Employee |
| DELETE | /api/employee/account | Employee |
| GET | /api/jobs | Public |
| GET | /api/jobs/:id | Public |
| GET | /api/jobs/employer/my-jobs | Employer |
| GET | /api/jobs/employer/analytics | Employer |
| GET | /api/jobs/employee/recommendations | Employee |
| POST | /api/jobs | Employer |
| PUT, DELETE | /api/jobs/:id | Owning employer |
| PATCH | /api/jobs/:id/toggle-status | Owning employer |
| POST | /api/applications/apply/:jobId | Employee; optional `resume` if already on profile |
| GET | /api/applications/my-applications | Employee |
| GET | /api/applications/employer/all | Employer |
| GET | /api/applications/job/:jobId | Owning employer |
| PATCH | /api/applications/:applicationId/status | Owning employer |
| GET | /api/applications/:id | Application owner (either role) |
| GET | /api/applications/check-applied/:jobId | Employee |
| GET | /api/notifications | Either role |
| PATCH | /api/notifications/mark-all-read | Either role |
| PATCH | /api/notifications/:id/read | Notification owner |
| DELETE | /api/notifications/:id | Notification owner |
| POST | /api/resume/analyze | Either role; JSON `resumeText`, optional `jobId` |


