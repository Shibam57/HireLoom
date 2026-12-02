# HireLoom frontend (repaired)

React 18 / Create React App, Redux Toolkit, Axios, React Router, Tailwind CSS and Socket.IO. The original employee and employer page structure and existing API paths have been retained. This source is intended to work with `backend-job-fixed.zip` (the corrected Express/Mongoose backend), not an older backend deployment.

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


Use the actual backend URL if it changes. Add a **Rewrite** (not a redirect) under Redirects/Rewrites: source `/*`, destination `/index.html`. This is required for React Router direct URLs and refreshes. Rebuild the static site whenever changing the frontend environment variables.

