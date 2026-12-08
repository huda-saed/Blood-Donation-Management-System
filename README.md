# Blood Donation Management System – Somaliland

**Official title:** *Design and Implementation of a Web-Based Blood Donation Management System for Somaliland.*

A full-stack web application that connects blood donors and hospitals in Somaliland.
Frontend: HTML5, CSS3, Bootstrap 5, JavaScript, Font Awesome, Chart.js.
Backend: Node.js + Express (REST API). Database: MySQL. Security: JWT, bcrypt, role-based access control.

---

## ⚠️ Honest status (please read)

| Item | Status |
|---|---|
| All source files written (frontend, backend, SQL) | ✅ Done |
| JavaScript syntax check (`node --check` on every file) | ✅ Passed |
| Small logic tests (date parsing, donor-name masking) | ✅ Passed |
| **Run the server against a real MySQL database** | ❌ **NOT done** – the build environment had no MySQL and no internet (`npm install` was not possible) |
| **Click-through test of every button in a browser** | ❌ **NOT done** |
| Somali translations | ⚠️ Written by an AI. Ask a native Somali speaker to review them. |

So the code is complete, but **it has not been run end-to-end**. Follow the steps below on your computer; if you see an error, send me the message and I will fix it. Where I know something is not finished, it is listed in *Known limitations* at the end.

---

## 1. Introduction

Hospitals in Somaliland often look for blood donors by phone calls and social media. This system gives them one place to request blood, find screened donors, and arrange donation appointments, while protecting donor privacy.

## 2. Problem statement

* Finding the right blood group quickly (especially in emergencies) is slow.
* There is no central record of donors, requests and donation history.
* Donor personal data can be exposed when numbers are shared in public groups.

## 3. Objectives

1. Register donors and hospitals with Somaliland regions and districts.
2. Let hospitals submit blood requests that an administrator approves.
3. Notify matching donors and let them book appointments.
4. Keep donation history and show statistics and reports (PDF / Excel).
5. Protect donor privacy and never decide medical eligibility automatically.

## 4. Features

* **4 roles:** Super Administrator, Hospital Administrator, Hospital Staff, Blood Donor – each with its own menu and permissions.
* **Super Admin:** statistics, approve/suspend hospitals, view/deactivate donors, approve/reject requests, activity log, reports.
* **Hospital:** profile, staff management, blood requests (create/edit/delete while pending, then In Progress → Fulfilled), privacy-safe donor search, invitations, appointments, donation records, reports.
* **Donor:** register, profile, availability switch, open requests for own blood group, book/confirm/reschedule/cancel appointments, donation history, notifications.
* **Notifications:** in-app, read/unread, history.
* **Reports:** monthly donations, blood-group stats, hospital stats, request stats, donation history; export **PDF** and **Excel**.
* **English / Somali** language switch (EN / SO buttons).
* **Responsive** layout (mobile, tablet, desktop), dark red / white / light gray design.

### How the privacy rules work
* Hospitals never see a donor's email, phone, age or address. Names are shortened (e.g. "Amina S.").
* Donor search shows **only donors that hospital staff marked "cleared"** after a real medical screening visit.
* The system **never decides medical eligibility**. A donor starts as *not screened*. A hospital records the result of the screening visit (cleared / deferred) when it completes a *screening* appointment.
* Contacting a donor is done by an in-app **invitation**; no contact details are shared.

### Main workflow
1. Hospital registers → status **Pending** → Super Admin **approves** it.
2. Approved hospital creates a **blood request** (Pending) → Super Admin **Approve / Reject**.
3. When approved, available donors of the same blood group in the same region get a **notification**.
4. Donor **books an appointment** (screening visit if not yet cleared) → hospital **confirms** → hospital **completes** it:
   * screening visit: staff record the screening result;
   * donation visit: a donation is recorded and the donor's last donation date is updated.
5. Hospital moves the request to **In Progress** and **Fulfilled**.

## 5. Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5.3, JavaScript (no framework), Font Awesome 6, Chart.js 4 (loaded from CDN) |
| Backend | Node.js 18+, Express 4, REST API |
| Database | MySQL 8.0.16+ (needed for CHECK constraints), `mysql2` |
| Security | JWT (`jsonwebtoken`), `bcrypt`, `helmet`, `express-rate-limit`, `express-validator`, `cors` |
| Reports | `pdfkit` (PDF), `exceljs` (Excel) |

## 6. Folder structure

```
blood-donation-somaliland/
├── frontend/
│   ├── assets/
│   │   ├── css/style.css
│   │   ├── js/  (i18n, common, login, register, dashboard, views-*.js)
│   │   └── images/logo.svg
│   └── pages/  index.html  login.html  register.html  dashboard.html
├── backend/
│   ├── config/       env.js, db.js
│   ├── controllers/  auth, donor, hospital, request, appointment, donation, notification, dashboard, report, activity, meta
│   ├── middleware/   auth.js (JWT + roles), validate.js, errorHandler.js
│   ├── models/       User.js, Donor.js, Hospital.js
│   ├── routes/       one file per feature + rules.js (validation)
│   ├── services/     notificationService, activityService, reportService
│   ├── app.js        server.js
├── database/  database.sql  seed.sql
├── docs/      project-documentation.md
├── .env.example   .gitignore   package.json   README.md
```

## 7. Installation (step by step)

**You need:** Node.js 18 or newer, MySQL 8 (or MySQL Workbench / XAMPP with MySQL 8), and internet (for `npm install` and the CDN libraries).

1. **Open a terminal** in the project folder `blood-donation-somaliland`.
2. **Install packages:** `npm install`
3. **Create the database.** Run the two SQL files in this order:
   ```
   mysql -u root -p < database/database.sql
   mysql -u root -p < database/seed.sql
   ```
   (Or open them in MySQL Workbench and run them. `database.sql` creates the database `blood_donation_somaliland`.)
4. **Create your settings file:** copy `.env.example` to `.env` and edit it:
   * `DB_PASSWORD` = your MySQL password
   * `JWT_SECRET` = a long random text (at least 32 characters)
5. **Start the system:** `npm start`
6. **Open the browser:** http://localhost:5000

The Express server serves **both** the API (`/api/...`) and the frontend pages, so you only start one thing. For development with auto-restart use `npm run dev`.

## 8. Demo login credentials (fake data only)

Password for **all** demo accounts: `Demo@12345`

| Role | Email |
|---|---|
| Super Administrator | `admin@demo.bdms.test` |
| Hospital Admin – Demo Hargeisa Hospital | `hospital1@demo.bdms.test` |
| Hospital Admin – Demo Burco Hospital | `hospital2@demo.bdms.test` |
| Hospital Staff (Hargeisa / Burco) | `staff1@demo.bdms.test` / `staff2@demo.bdms.test` |
| Donors (8 samples) | `donor1@demo.bdms.test` … `donor8@demo.bdms.test` |

All names, emails and phone numbers are made up. **Delete these accounts before any real use.**

## 9. API endpoints

Base URL: `/api`. Send `Authorization: Bearer <token>` for protected routes. Replies look like `{ "success": true, "data": ... }` or `{ "success": false, "message": "..." }`. List endpoints also return `pagination`.

| Method & path | Who | Purpose |
|---|---|---|
| POST `/auth/register/donor` | public | Register donor |
| POST `/auth/register/hospital` | public | Register hospital + administrator (status pending) |
| POST `/auth/login` | public | Login, returns JWT |
| GET `/auth/me` · POST `/auth/logout` | logged in | Current user · log logout |
| PUT `/auth/profile` · POST `/auth/change-password` · PATCH `/auth/language` | logged in | Update own data |
| GET `/meta/regions` | public | Regions with cities |
| GET `/hospitals/public` | public | Approved hospitals (name, city only) |
| GET `/dashboard` | logged in | Dashboard data for own role |
| GET `/donors/me` · PUT `/donors/me` | donor | Own profile / update (incl. availability) |
| GET `/donors` · PATCH `/donors/:id/active` | super admin | List/filter donors · activate/deactivate |
| GET `/donors/search` | hospital | Privacy-safe search of screened donors |
| POST `/donors/:id/invite` | hospital | Send in-app invitation |
| GET `/hospitals` · PATCH `/hospitals/:id/status` | super admin | List · approve / suspend |
| GET/PUT `/hospitals/me` | hospital (PUT: admin) | Own hospital profile |
| GET/POST `/hospitals/me/staff` · PATCH `/hospitals/me/staff/:userId/active` | hospital admin | Manage staff |
| GET `/requests` | super admin, hospital | List with filters |
| GET `/requests/open` | donor | Open requests for own blood group |
| GET `/requests/:id` | super admin, hospital | One request |
| POST `/requests` · PUT `/requests/:id` · DELETE `/requests/:id` | hospital (DELETE also super admin) | Create / edit / delete (pending only for hospitals) |
| PATCH `/requests/:id/status` | super admin, hospital | Approve, reject, in_progress, fulfilled (allowed changes depend on role) |
| GET/POST `/appointments` | donor, hospital (GET also admin) | List / create |
| PATCH `/appointments/:id` | donor, hospital | `action`: confirm, reschedule, cancel, complete |
| GET/POST `/donations` | all (POST: hospital) | History / record donation |
| GET `/notifications` · GET `/notifications/unread-count` | logged in | List / count |
| PATCH `/notifications/read-all` · PATCH `/notifications/:id/read` · DELETE `/notifications/:id` | logged in | Read / delete |
| GET `/reports/summary` | super admin, hospital | Chart data |
| GET `/reports/export/:report?format=pdf|xlsx` | super admin, hospital | `donations`, `requests` (all); `hospitals`, `donors` (super admin only) |
| GET `/activity` | super admin | Activity log |

## 10. Security summary

* Passwords hashed with **bcrypt** (cost 12 by default). Demo hashes use cost 10.
* **JWT** (8 h by default) checked on every protected route; the user is re-loaded from the database, so a deactivated account stops working immediately.
* **Role-based access control** in middleware (`authorize(...)`), plus ownership checks in controllers (a hospital can only touch its own data).
* **Server-side validation** of every input (`express-validator`). **SQL injection:** all queries use `?` placeholders.
* `helmet` security headers + Content-Security-Policy, rate limits (login: 10 failed tries / 15 min), JSON size limit.
* Errors never show SQL or stack traces in production. `.env` is in `.gitignore`.
* All text from the database is HTML-escaped in the browser (`UI.esc`).
* The token is kept in `sessionStorage` (cleared when the tab closes). This is simple, but a cookie with `HttpOnly` would be stronger against XSS – see limitations.
* Every important action is written to `activity_logs`.

## 11. Deployment (short guide)

1. Use a Linux server or a Node host (Render, Railway, VPS). Use a managed MySQL 8 (or install MySQL).
2. Import `database/database.sql` (**do not import `seed.sql`** in production).
3. Set environment variables from `.env.example`; set `NODE_ENV=production` and a **new strong `JWT_SECRET`**.
4. `npm install --omit=dev` then `npm start` (use `pm2` to keep it running).
5. Put **Nginx / the host's HTTPS** in front. Always use HTTPS in production.
6. Create your own Super Administrator: register any account through SQL by inserting a user with role `super_admin` and a bcrypt hash you generate (for example with `node -e "console.log(require('bcrypt').hashSync('YourStrongPassword1',12))"`).

## 12. Known limitations (honest list)

* **Not tested end-to-end** (see the status table at the top).
* Frontend libraries load from CDNs; the browser needs internet. No SRI hashes are added.
* Notification texts are stored in English; only the interface is translated.
* The Somali dictionary covers the main interface words; long messages may stay in English.
* A hospital user's request to a donor is an in-app invitation only; there is no SMS/email sending.
* Donors cannot "accept" a request directly; they book an appointment instead.
* Blood-group *compatibility* (e.g., O- can give to others) is intentionally **not** automated: notifications go to the **same** blood group only.
* Staff accounts are deactivated, not deleted (to keep history).
* Password reset by email is not included.
* No automated test suite; no refresh tokens.
