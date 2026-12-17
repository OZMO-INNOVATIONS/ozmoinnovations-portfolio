# OZMO Innovations — Sales Portfolio & Project Showcase Platform

A production-ready internal Sales Portfolio, Project Management, and Customer Presentation platform for **OZMO Innovations**, built strictly with **HTML5, CSS3, Vanilla JavaScript (ES6+), Lucide Icons, Google Fonts**, and **Supabase** (PostgreSQL, Auth, Storage, Row Level Security, and Edge Functions).

---

## Architecture & File Structure

```text
ozmoinnovations-portfolio/
├── index.html                # Session & role router (redirects to admin, staff, or login)
├── login.html                # Authentication, forgot password, and password recovery
├── admin.html                # Admin Console (Dashboard, Projects, Services, Products, Staff, Analytics, Settings)
├── staff.html                # Staff / BDE Project Library, Services Explorer, OZMO Products
├── project-details.html      # Detailed project view + live demo links + presentation launcher
├── presentation.html         # Distraction-free full-screen Customer Presentation Mode
├── product-details.html      # OZMO Products showcase page (e.g., EMEY CHAT)
├── 404.html                  # Not found page
│
├── assets/
│   └── logo/
│       ├── ozmo-logo.jpg     # Brand logo
│       └── ozmo-mark.svg     # Vector monogram
│
├── css/
│   ├── global.css            # Design tokens (#FFFFFF, #F7F8FA, #141414, #2BEE34, #737373, #EAEAEA)
│   ├── components.css        # Buttons, badges, forms, tables, modals, toasts, states
│   ├── auth.css              # Login & recovery styles
│   ├── dashboard.css         # Sidebar, topbar, KPI cards, analytics charts
│   ├── projects.css          # Project cards, uploader, reorder table, details grid
│   ├── presentation.css      # Agency portfolio presentation mode & lightbox
│   └── responsive.css        # Desktop, tablet, and mobile breakpoints
│
├── js/
│   ├── env.example.js        # Template for SUPABASE_URL & SUPABASE_ANON_KEY
│   ├── env.js                # Frontend Supabase configuration (public values only)
│   ├── config.js             # Constants, categories, icons, and config validator
│   ├── supabase-client.js    # Singleton Supabase JS client & session storage adapter
│   ├── components.js         # Modals, confirm dialogs, toasts, skeletons, formatters
│   ├── auth.js               # Login, password reset, recovery, session & profile loading
│   ├── permissions.js        # Server-verified auth & role route guard
│   ├── storage.js            # ozmo-projects upload, WebP optimization, signed URLs, delete
│   ├── analytics.js          # Staff activity & project view tracking + Admin analytics
│   ├── projects.js           # Projects CRUD, duplicate, drag-drop reorder, pagination
│   ├── services.js           # Company Services CRUD & project linking
│   ├── products.js           # OZMO Products CRUD & product image management
│   ├── admin.js              # Admin Portal controller
│   ├── staff.js              # Staff / BDE Portal controller
│   ├── project-details.js    # Project details view controller
│   ├── presentation.js       # Full-screen presentation mode & keyboard navigation
│   └── product-details.js    # Product showcase controller
│
└── supabase/
    ├── migrations/
    │   ├── 001_initial_schema.sql
    │   ├── 002_rls_policies.sql
    │   └── 003_storage_setup.sql
    ├── functions/
    │   └── manage-staff/
    │       └── index.ts
    └── seed.sql
```

---

## Supabase Setup Guide

### 1. Run Database Migrations
In your **Supabase Dashboard → SQL Editor**, execute the migration files in exact numerical order:

1. `supabase/migrations/001_initial_schema.sql` — Creates all 10 tables (`profiles`, `projects`, `project_images`, `project_links`, `services`, `service_projects`, `products`, `product_images`, `staff_activity`, `project_views`), indexes, triggers, and privilege-escalation guards.
2. `supabase/migrations/002_rls_policies.sql` — Enables Row Level Security on every table, creates `private.is_admin()` / `private.is_active_user()` helpers, and enforces Admin vs. Staff permissions at the database layer.
3. `supabase/migrations/003_storage_setup.sql` — Creates the private `ozmo-projects` storage bucket (10 MB limit, WebP/PNG/JPEG/SVG) and Storage RLS policies.

### 2. Optional Initial Seed Data
Run `supabase/seed.sql` in the SQL Editor to populate:
- 10 initial Company Services
- **EMEY CHAT** under `products`
- 11 initial OZMO project entries (status & category only; no invented URLs or descriptions)

### 3. Create Your First Admin Account
1. In **Supabase Dashboard → Authentication → Users**, click **Add user → Create new user** with your Admin email & password (check **Auto Confirm User**).
2. Promote that user to `admin` in the **SQL Editor**:

```sql
update public.profiles
set role = 'admin', is_active = true
where email = 'admin@ozmoinnovations.com';
```

### 4. Deploy the Staff Management Edge Function
Staff account creation, password resets, and deactivation use `supabase/functions/manage-staff/index.ts` so the `SUPABASE_SERVICE_ROLE_KEY` is **never** exposed to the browser.

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy manage-staff
```

Verify that `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are available in the Edge Function environment (Supabase injects them automatically in hosted projects).

### 5. Configure Frontend Environment (`js/env.js`)
Edit `js/env.js` and add your public Supabase credentials:

```js
window.__OZMO_ENV__ = {
  SUPABASE_URL: 'https://YOUR_PROJECT_REF.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR_SUPABASE_ANON_KEY',
};
```

> **Security Note:** Never place `SUPABASE_SERVICE_ROLE_KEY` or personal access tokens in `js/env.js` or any frontend file.

---

## Local Running & Verification

Because the frontend uses native ES6 modules (`type="module"`), serve the directory over HTTP (not `file://`):

```bash
npx serve . -l 4173
# or: python3 -m http.server 4173
```

Then open `http://localhost:4173/login.html` in your browser.

### End-to-End Acceptance Checklist
1. Sign in as **Admin** → lands on `admin.html` with live database KPIs.
2. Open **Add New Project** → enter details, upload thumbnail/logo/screenshots (saved as WebP in `ozmo-projects/<project-id>/`), add Live Demo URL, select category & services, toggle **Publish to Staff Library**, and save.
3. Sign out and sign in as **Staff / BDE** → lands on `staff.html` with only published projects visible and zero edit/delete controls.
4. Search/filter to locate the published project → open **Details** → launch **Presentation Mode** (`←` / `→` keyboard navigation, `F` fullscreen) → click **Live Demo Website** (opens external URL in a new tab).
5. Sign back in as **Admin** → confirm **Project Views** and **Staff Activity** logged the view, presentation, and demo click in PostgreSQL.

---

## Deployment
Deploy the static frontend (`index.html`, `login.html`, `admin.html`, `staff.html`, `project-details.html`, `presentation.html`, `product-details.html`, `404.html`, `assets/`, `css/`, `js/`) to any static host such as **Vercel**, **Cloudflare Pages**, or **Netlify**, ensuring `js/env.js` contains your production `SUPABASE_URL` and `SUPABASE_ANON_KEY`, and add your production origin URL under **Supabase Dashboard → Authentication → URL Configuration**.
# ozmoinnovations-portfolio
