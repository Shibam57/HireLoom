# Job Platform Backend — repaired edition

Express REST API, Mongoose/MongoDB, JWT authentication, Socket.IO notifications, Cloudinary uploads and optional AI-assisted matching. Existing API prefixes and route names are retained.

## Quick start

Requirements: Node.js 20+ (22 recommended), npm, and MongoDB (local or Atlas).

```bash
npm ci
```

Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`). Set `MONGO_URI`, `CLIENT_URL`, and two different random JWT secrets. Run this command twice to generate secrets:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Set Cloudinary credentials to enable file uploads. The backend can run without Cloudinary, but uploads return 503 until configured. OpenAI is optional: set `ENABLE_OPENAI_ANALYSIS=true` and `OPENAI_API_KEY` only after addressing applicant consent, data processing and privacy requirements. Without it, local keyword matching is used.

```bash
npm run dev
# or: npm start
```

The default URL is `http://localhost:5000`. `GET /api/health` returns 200 when the database is connected. The server waits for database connectivity and model indexes before listening. If startup fails due to existing duplicate records, inspect and resolve duplicates in your database; no automatic destructive migration is performed.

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

### Frontend compatibility and deliberate changes

- Existing route paths and primary response fields are retained. Old JWTs and refresh cookies are not compatible with typed tokens and hashed refresh storage; users need to sign in again. One refresh session per user is retained from the original design. Serialize refresh requests; a rotated token cannot be used twice. Logout/password changes invalidate refresh tokens; already issued access tokens expire normally. Account deactivation blocks subsequent authenticated HTTP requests.
- Socket.IO **must** authenticate at connection time: `io(API_URL, { auth: { token: accessToken } })`. Reconnect with a new access token after refresh or expiry. The old `join` event is no longer trusted; the server assigns the authorized room. The `notification` event payload remains `{ notification: ... }`.
- Registration retains the employer confirmation and password-complexity rules; employee confirmation is checked when supplied. Indian 10-digit mobile validation is applied consistently. Skills are normalized to lowercase, while descriptive job fields retain capitalization.
- Salary values must be finite, nonnegative and maximum >= minimum. Partial updates and zero values are supported; no arbitrary currency-dependent 1000-unit minimum gap is imposed. Existing default currency USD is retained; pass `currency: 'INR'` if desired.
- List pagination accepts page >= 1 and limit 1–100; sorting is restricted to supported fields. Search terms are treated literally. Public job lists/recommendations exclude expired jobs. A date-only deadline expires at the end of that UTC date.
- Job deletion returns 409 when applications exist; close the job instead to retain history. Employer deactivation closes its jobs. Saved jobs require a valid job ID. Account deletion remains soft deactivation, not irreversible data erasure.
- Application analysis accepts optional `resumeText`; otherwise, it scores the employee profile, **not the uploaded PDF/Word contents**. The response includes `analysisSource` and `analysisStatus`. The original upload workflow is retained; automatic PDF/Word parsing is not implemented. AI scoring is advisory, not a hiring decision. Existing applications may need a data migration to label prior results accurately. Background analysis and matching notifications run within the Node process and are not durable across restarts; a production job queue is recommended.
- Cloudinary uploads now check MIME type, file signatures and sizes before transfer. This is not malware scanning. The original public-delivery resume URL contract is retained for frontend compatibility; before using real applicant data, migrate to private/authenticated assets with authorized, expiring downloads and implement retention/deletion and malware scanning. Existing public assets are not automatically migrated or revoked. Old replaced assets may require cleanup.

## Tests

```bash
npm run check
npm test
npm audit --omit=dev
```

The included offline unit/regression tests cover validation, literal regex search, pagination, password constraints, JSON profile fields and job updates with mock models. Syntax checks cover all project JavaScript files. Live MongoDB, Cloudinary, OpenAI and Socket.IO integration tests have not been run in the repair environment because npm registry access failed (EAI_AGAIN). The existing locked dependency versions were retained; no claim of a clean dependency audit is made. In particular, review/update legacy Multer and Cloudinary dependencies before production and repeat upload/integration tests after upgrading.

Suggested integration checks after `npm ci`: register both roles; log in and refresh; verify rejected role access; create, edit, filter and close a job; upload a resume; apply twice and confirm 409; view applications and update status; verify authenticated socket notification delivery; test account deactivation and invalid credentials. Test all against a disposable database first. Because this ZIP contains only the backend, frontend integration has not been verified.

## Demo seed (optional)

Never run a seed against production. Set `ALLOW_DEMO_SEED=true` and a unique `DEMO_PASSWORD` of at least 12 characters in a development `.env`, then run `npm run seed`. The script inserts demo users and jobs without deleting existing data. It refuses to run if demo emails already exist. Demo email addresses are `employer@demo.com` and `employee@demo.com`. If a seed fails partway through, inspect the development database before retrying.

## Docker

```bash
docker build -t jobplatform-backend .
docker run --rm --env-file .env -p 5000:5000 jobplatform-backend
```

Use a reachable MongoDB hostname (container localhost is not the host). The Docker image uses Node 22, npm ci and a non-root user; `.env` is excluded from the build context. Use a production-appropriate HTTPS reverse proxy and secure cookies.

## Credentials

The original archive included `.env`. It is intentionally omitted from this deliverable. Rotate any exposed MongoDB credentials, JWT secrets, Cloudinary secret and OpenAI key. Do not commit secrets. Use `.env.example` as your configuration template.
