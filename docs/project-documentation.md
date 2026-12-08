# Project Documentation – Blood Donation Management System (Somaliland)

## 1. Roles and permissions

| Feature | Super Admin | Hospital Admin | Hospital Staff | Donor |
|---|:-:|:-:|:-:|:-:|
| View global dashboard and statistics | ✔ | own hospital | own hospital | own data |
| Approve / suspend hospitals | ✔ | | | |
| View / activate / deactivate donors | ✔ | | | |
| Approve / reject blood requests | ✔ | | | |
| Create / edit / delete blood requests | | ✔ | ✔ | |
| Mark request In Progress / Fulfilled | ✔ | ✔ | ✔ | |
| Search screened donors, invite donors | | ✔ | ✔ | |
| Create / confirm / reschedule / cancel / complete appointments | view only | ✔ | ✔ | confirm, reschedule, cancel, request |
| Record donations | | ✔ | ✔ | view own |
| Manage staff accounts | | ✔ | | |
| Edit hospital profile | | ✔ | | |
| Edit own profile, availability | all (own) | ✔ | ✔ | ✔ |
| Reports and PDF/Excel export | ✔ (4 reports) | ✔ (2 reports) | ✔ (2 reports) | |
| Activity log | ✔ | | | |

Hospital features need the hospital status to be **approved**.

## 2. Database design (normalized)

Tables: `regions`, `cities`, `users`, `hospitals`, `hospital_staff`, `donors`, `blood_requests`, `appointments`, `donations`, `notifications`, `activity_logs`.

Relationships:
* `regions 1—N cities`
* `users 1—1 donors` (role donor) · `users 1—1 hospital_staff N—1 hospitals` (role hospital_admin / hospital_staff)
* `hospitals 1—N blood_requests`, `hospitals 1—N appointments`, `hospitals 1—N donations`
* `donors 1—N appointments`, `donors 1—N donations`
* `blood_requests 1—N appointments` (optional) and `1—N donations` (optional)
* `appointments 1—0..1 donations`
* `users 1—N notifications`, `users 1—N activity_logs`

Constraints: primary keys on all tables, foreign keys with `ON DELETE CASCADE / SET NULL` where suitable, unique email / licence / one-donor-per-user, CHECK constraints (age 18–100, units 1–50 for requests, 1–5 for donations), indexes on search and filter columns (blood group + region + availability, request status, appointment time, notification user + read state, log date).

Key design decisions:
* `donors.screening_status` (`not_screened`, `cleared`, `deferred`) is changed **only** by hospital staff when they complete a *screening* appointment. No code calculates eligibility from age or dates.
* `appointments.awaiting` stores who must answer next (donor or hospital), so "confirm" works in both directions.
* Dates are returned as text (`dateStrings`) to avoid time-zone shifts. Appointment times are saved as entered (local time).

## 3. Status rules

**Blood request**

| From | To | By |
|---|---|---|
| pending | approved, rejected | Super Admin |
| approved | in_progress, fulfilled, rejected | Super Admin |
| approved | in_progress | Hospital |
| in_progress | fulfilled, rejected | Super Admin |
| in_progress | fulfilled | Hospital |

Hospitals can edit or delete only **pending** requests.

**Appointment:** `scheduled` → (`confirm`) `confirmed` → (`complete`) `completed`; `reschedule` sets `rescheduled` and moves the "awaiting" side to the other party; `cancel` sets `cancelled`.

## 4. Request flow when a request is approved

The system notifies donors where: same blood group **and** same region as the hospital, `is_available = 1`, account active, and screening status is not `deferred` (max 500). Message says final screening is done by hospital staff.

## 5. Testing status

| Test | Result |
|---|---|
| `node --check` on all JavaScript files | Passed |
| Logic test: date parsing, name masking | Passed |
| Server start with MySQL, API calls, browser UI | **Not run** (no MySQL / internet in the build environment) |

Suggested manual test list for you:
1. Login as each demo role; check the menu changes.
2. Register a new donor and a new hospital; approve the hospital as admin.
3. Create a request as hospital → approve as admin → check the donor's notifications.
4. Donor books appointment → hospital confirms → complete (screening) → search shows the donor.
5. Create donation appointment → complete → check donation history and charts.
6. Export each report as PDF and Excel.
7. Switch EN / SO. Resize the browser to phone width.

## 6. Ideas for future work
SMS/email notifications, HttpOnly-cookie sessions, password reset, donor "I can help" responses, automated tests, map of hospitals, audit export.
