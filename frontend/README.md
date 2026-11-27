# HireLoom frontend (repaired)

React 18 / Create React App, Redux Toolkit, Axios, React Router, Tailwind CSS and Socket.IO. The original employee and employer page structure and existing API paths have been retained. This source is intended to work with `backend-job-fixed.zip` (the corrected Express/Mongoose backend), not an older backend deployment.

## Start locally

Use Node.js 22 and npm. From this directory (the folder containing `package.json`):

```sh
npm ci
npm test
npm start
```

The existing `.env` is included because it contains only the public backend URLs supplied by the user, not secrets. To run against a local backend instead, change `.env` to the following (or copy `.env.example`):

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

Restart `npm start` after changing environment variables. CRA embeds `REACT_APP_*` variables in the browser bundle. Never put MongoDB, JWT, Cloudinary, or OpenAI credentials in these variables. The `.npmrc` uses the legacy peer resolution mode to install the retained CRA 5 lockfile consistently. No dependencies were upgraded or security-audited; CRA is a legacy build tool and a separate migration/dependency review is recommended.

The development Dockerfile starts the React development server at port 3000. It excludes `.env` from its build context. If running Docker Compose, pass `REACT_APP_API_URL` and `REACT_APP_SOCKET_URL` as environment variables to the frontend container; URLs must be reachable from the user's browser, not Docker service names. For production, use the static site deployment below instead of the development Dockerfile.

## Deploy frontend on Render

In the existing HireLoom GitHub repository, replace the contents of `frontend/` with the files in this archive (including hidden files). Keep your backend folder and root compose file. Do not create `frontend/frontend/`. Do not commit `node_modules`, `build`, or secrets.

Create or edit a Render **Static Site** connected to the `main` branch:

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` (for the existing monorepo) |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `build` |
| Node version | 22.x (also declared in package.json and .nvmrc) |

Add these environment variables to the static site before building (even if `.env` is absent from Git):

```env
REACT_APP_API_URL=https://hireloom-backend-62py.onrender.com/api
REACT_APP_SOCKET_URL=https://hireloom-backend-62py.onrender.com
```

Use the actual backend URL if it changes. Add a **Rewrite** (not a redirect) under Redirects/Rewrites: source `/*`, destination `/index.html`. This is required for React Router direct URLs and refreshes. Rebuild the static site whenever changing the frontend environment variables.

### Backend settings

In the Render backend Web Service, confirm the corrected backend source is deployed; the backend health URL is `https://hireloom-backend-62py.onrender.com/api/health`. The live service was not tested as part of this repair. Set `CLIENT_URL` to your exact frontend origin (no trailing slash), optionally comma-separated with `http://localhost:3000` for local testing. Use `NODE_ENV=production`, `COOKIE_SAME_SITE=none` where cross-site HTTPS is required, and `TRUST_PROXY=1` on Render. The refresh cookie is HttpOnly and credentialed Axios requests are enabled. Browsers that block cross-site cookies may require same-site custom domains or a same-origin proxy; CORS alone cannot bypass browser cookie restrictions. Render Free services may sleep, so a first request may be slow. See the corrected backend README for the other server variables and MongoDB configuration.

## Changes

- Axios interceptors share a single refresh request, never recursively refresh the refresh endpoint, retry a protected request only once, preserve tokens on transient refresh failures, and clear invalid sessions. Session generation prevents a late refresh response from restoring a cleared session in the current tab. Redux reducers no longer perform socket side effects.
- Socket.IO supplies the JWT in its handshake and reconnects after token rotation. The notification bell reloads server counts on connection and incoming events, coalesces bursts, uses a disconnected polling fallback, marks notifications as read and navigates to internal links. No unverified join payloads are sent.
- Profile resume uploads update Redux immediately; both upload forms check PDF/DOC/DOCX extensions and the backend's 5 MB limit. Server-side validation remains authoritative. Password changes sign the user out because the backend invalidates the refresh cookie. Unsupported forgot-password placeholder removed; no server reset API exists.
- Job posting preserves existing currency, zero salaries, ranges, and comma-containing responsibilities when editing. New jobs default to INR, matching the existing form labels, and the currency is editable. Job cards and details format the stored currency. Expired jobs cannot be applied to via the UI; the backend performs the final check. Existing records with incorrect currency labels need a separate database review.
- Job search is debounced and discards stale responses. Saved-job toggles use server IDs. Employer job/application lists have page controls. Employee application filtering and dashboard totals read all pages because the existing backend employee route does not provide status filtering/counts; server-side aggregate counts are recommended for very large histories.
- ATS display distinguishes pending, failed and completed (including 0%). Applicants can optionally paste resume text; otherwise the backend evaluates profile content, not automatically extracted PDF/Word content. The employer page identifies the source and has a refresh button. These scores are screening aids, not final hiring decisions.
- Responsive sidebar alignment, mobile page layout, table scrolling, animation import, keyboard labels, notification menu behavior, route index redirects, loading/error states, unused import cleanup, and deployment metadata were improved.

## Verification and limitations

`npm test` runs 12 dependency-free Node regression tests. Axios and Socket.IO are test doubles, not live services. The tests cover refresh concurrency and failure, session clearing, authenticated reconnect, resume bounds, job availability, salary formats, ATS display, and paginated application aggregation. All 12 passed in the repair environment. Static TypeScript parsing checked all 30 JS/JSX source files and local imports, with no detected syntax errors, missing local imports, unresolved identifiers or unused declarations in the targeted diagnostics. `npm ci --dry-run --offline --ignore-scripts --no-audit --no-fund` passed with the included `.npmrc`.

**Not verified:** package installation failed because registry.npmjs.org could not be resolved, so `npm run build` could not execute (react-scripts not installed). Real dependency exports, Tailwind production compilation, CRA/ESLint build, rendered browser layout, live MongoDB/Cloudinary/OpenAI/API calls, Socket.IO and Render deployment remain untested. Do not consider this a production certification. Access tokens remain in localStorage for compatibility; XSS hardening and a migration to a stronger session architecture should be reviewed. Refresh coordination is per tab, not across independent browser tabs. The backend still needs its own secure resume storage review. An unavailable logout endpoint can only clear local state; the UI warns when server logout was not confirmed.

### Manual acceptance checklist after installing dependencies

1. Run `npm ci`, `npm test`, `npm run build`, and `npm start` successfully.
2. Verify backend `/api/health` and browser network/CORS requests.
3. Register and sign in as an employee and employer; reload protected routes; verify wrong-role redirects and invalid credentials.
4. Post, edit, filter, paginate, close and delete eligible jobs. Check currency, zero salary and deadline displays.
5. Save/unsave jobs, edit an employee profile, upload a resume, apply with existing or new resume, and confirm duplicate/closed-job prevention.
6. Review employer applicants, ATS pending/completed status, pagination, and application status updates. Confirm employee notification delivery and mark-read behavior.
7. Test session renewal after the access token expires, logout, and password changes; test browsers with different cookie policies.
8. Check small mobile screens and refresh a nested React Router page on Render.
