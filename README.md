# Campus Inventory Manager

A small web app for tracking shared equipment/supplies, letting staff request items for checkout, and letting an admin manage stock, users, and approvals.

Built with plain **HTML, CSS, and JavaScript** — no backend, no build step, no frameworks. Data is stored in the browser via `localStorage`, which stands in for a database for this coursework project.

## Running it

No install step is needed. Either:

- Open `index.html` directly in a browser, or
- Serve the folder with any static server, e.g. `python3 -m http.server 8000` and visit `http://localhost:8000`.

## Demo accounts

| Role  | Username | Password  |
|-------|----------|-----------|
| Admin | `admin`  | `admin123`|
| User  | `jane`   | `user123` |

New visitors can also self-register (always as a regular `user` — an existing admin promotes other accounts from the admin panel).

To wipe all data and reseed the demo accounts/items, open the browser console on any page and run `resetDatabase()`.

## Features

**Everyone (after logging in)**
- Browse the inventory catalog with search and category filtering
- See live availability (total stock minus what's currently checked out)
- Submit a checkout request for an item, with an optional note
- Track the status of their own requests (pending / approved / rejected / returned) and mark an approved item as returned

**Admin only**
- Full CRUD on inventory items (name, category, location, quantity, low-stock threshold, description)
- Manage the categories and locations used to organize items
- Approve or reject pending checkout requests (stock availability is re-checked at approval time)
- View the full request history across all users
- Manage user accounts: create accounts, promote/demote admin rights, delete accounts (the last remaining admin can't be deleted or demoted)
- Dashboard stat tiles: total items, low-stock alerts, pending requests, active checkouts, registered users

## Architecture

- `index.html` — login / self-registration
- `dashboard.html` + `js/dashboard.js` — regular user view
- `admin.html` + `js/admin.js` — admin view (route-guarded; non-admins are redirected to the dashboard)
- `js/storage.js` — the "database" layer: reads/writes five `localStorage` tables (`users`, `categories`, `locations`, `items`, `requests`) through small CRUD helper objects (`Items`, `Categories`, `Locations`, `Users`, `Requests`), plus the demo-data seeder
- `js/auth.js` — login, self-registration, logout, and the `requireLogin()` / `requireAdmin()` route guards used at the top of each protected page
- `css/style.css` — shared styling for every page (cards, tables, tabs, modals, badges, forms)

Each page loads `storage.js` and `auth.js` before its own page-specific script, so the same data layer and auth guard are reused everywhere.

## Grading-criteria mapping

- **3.0 — core functionality**: item CRUD, categories/locations, browsing, and the request/return flow all work.
- **4.0 — multi-user with login/logout**: real (if client-side) authentication, session persisted in `localStorage`, self-registration creates ordinary user accounts.
- **5.0 — admin configuration**: a dedicated admin role that manages items, categories, locations, users (including promoting other admins), and approves/rejects every checkout request.
