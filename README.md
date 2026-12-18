# Bluepine Loans — Admin Portal

Internal administration portal for the Bluepine Loans backend. Built with
Next.js (App Router), React, and Tailwind CSS v4. It is a client-rendered app
that talks to the backend API using a Bearer (JWT) token.

## Features

- **Auth** — email/password sign-in against `POST /api/admin/auth`; JWT stored
  in `localStorage`; routes under `(app)` are guarded and redirect to `/login`.
- **Dashboard** — headline stats (`/api/admin/stats`) and charted analytics
  (`/api/admin/analytics`) with a selectable time range.
- **Applications** — searchable, filterable, paginated list; detail view with
  status updates, audited reveal of SSN / driver's license / account number
  (admin & reviewer), loan-agreement PDF download, CSV export, and delete
  (admin only).
- **Admin users** — list, search by role, activate/deactivate, and permanently
  delete (admin only; you cannot delete yourself or the last active admin).
- **Messages** — read contact-form submissions.

Role gating in the UI mirrors the backend's `requireAuth([...])` checks; the
backend remains the source of truth.

> Note: This portal intentionally does **not** collect or display online-banking
> usernames/passwords. Bank ownership should be verified via account/routing
> details or Plaid, never by capturing login credentials.

## Getting started

```bash
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_URL
npm install
npm run dev                        # http://localhost:3001
```

Set `NEXT_PUBLIC_API_URL` to the backend's API root, including `/api`
(default `http://localhost:5001/api`). The backend's CORS `origin` list must
include this portal's origin — add `http://localhost:3001` while developing.

## Scripts

- `npm run dev` — start the dev server on port 3001
- `npm run build` — production build
- `npm run start` — serve the production build on port 3001
