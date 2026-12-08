# 🩸 Blood Donation Management System – Somaliland

### Design and Implementation of a Web-Based Blood Donation Management System for Somaliland

A full-stack web application designed to connect blood donors and hospitals across Somaliland. The system helps hospitals manage blood requests, find eligible donors, arrange appointments, and maintain donation records while protecting donor privacy.

---

## 📌 Project Overview

The Blood Donation Management System provides a centralized platform for managing blood donation activities in Somaliland.

It helps reduce delays in finding blood donors, improves communication between hospitals and donors, and supports organized blood donation management.

## ✨ Key Features

- **User Management:** Separate roles and permissions for administrators, hospitals, hospital staff, and donors.
- **Donor Registration:** Donors can create accounts and manage their profiles.
- **Hospital Management:** Hospitals can register, manage staff, and update their profiles.
- **Blood Requests:** Hospitals can create and manage blood requests.
- **Donor Search:** Hospitals can search for screened donors while protecting personal information.
- **Appointment Management:** Donors can book, confirm, reschedule, and cancel appointments.
- **Donation History:** Records completed blood donations.
- **Notifications:** In-app notifications for important activities.
- **Reports and Statistics:** View reports and export data as PDF or Excel.
- **Bilingual Interface:** Supports English and Somali.
- **Responsive Design:** Works on desktop, tablet, and mobile devices.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5, JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JWT, bcrypt |
| Security | Helmet, Express Validator, Rate Limiting |
| Charts | Chart.js |
| Icons | Font Awesome |
| Reports | PDFKit, ExcelJS |

## 👥 User Roles

1. **Super Administrator** – Manages hospitals, donors, blood requests, reports, and system activities.
2. **Hospital Administrator** – Manages hospital information, staff, requests, appointments, and reports.
3. **Hospital Staff** – Handles donor screening, appointments, and donation records.
4. **Blood Donor** – Registers, manages availability, views blood requests, and books appointments.

## 🔐 Security and Privacy

- Passwords are protected using bcrypt hashing.
- JWT authentication protects authorized routes.
- Role-based access control restricts user permissions.
- Server-side input validation helps protect the system.
- SQL queries use parameterized placeholders.
- Hospitals cannot see donors' private contact information.
- Medical eligibility is not automatically determined by the system.

## 📂 Project Structure

```text
blood-donation-somaliland/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── app.js
│   └── server.js
│
├── frontend/
│   ├── assets/
│   │   ├── css/
│   │   ├── js/
│   │   └── images/
│   └── pages/
│
├── database/
│   ├── database.sql
│   └── seed.sql
│
├── docs/
│   └── project-documentation.md
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation and Setup

### Requirements

- Node.js 18 or newer
- MySQL 8.0.16 or newer
- npm
- Internet connection for package installation and CDN libraries

### Step 1: Clone the Repository

```bash
git clone https://github.com/huda-saed/Blood-Donation-Management-System.git
```

### Step 2: Open the Project Folder

```bash
cd Blood-Donation-Management-System
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Create the Database

Run the SQL files in this order:

```bash
mysql -u root -p < database/database.sql
mysql -u root -p < database/seed.sql
```

Alternatively, open the SQL files using MySQL Workbench and execute them in the same order.

### Step 5: Configure Environment Variables

Create a `.env` file based on `.env.example`.

Update the database password and JWT secret:

```env
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_long_random_secret
```

Use your own secure values. Do not upload your `.env` file to GitHub.

### Step 6: Start the Application

```bash
npm start
```

For development:

```bash
npm run dev
```

### Step 7: Open in Your Browser

```text
http://localhost:5000
```

## 🧪 Demo Login Accounts

The project includes sample accounts for testing.

**Password for all demo accounts:** `Demo@12345`

| Role | Email |
|---|---|
| Super Administrator | admin@demo.bdms.test |
| Hospital Admin | hospital1@demo.bdms.test |
| Hospital Admin | hospital2@demo.bdms.test |
| Hospital Staff | staff1@demo.bdms.test |
| Hospital Staff | staff2@demo.bdms.test |
| Donors | donor1@demo.bdms.test – donor8@demo.bdms.test |

**Note:** These are fictional demo accounts. Delete them before using the system with real data.

## 🔗 API Overview

The backend provides REST API endpoints for:

- Authentication and user registration
- Donor and hospital management
- Blood requests
- Appointments
- Donation records
- Notifications
- Dashboard statistics
- Reports and activity logs

Base API path:

```text
/api
```

## 🚀 Deployment

The application can be deployed to a Node.js hosting provider or Linux server with a MySQL database.

Production deployment should use:

- HTTPS
- Secure environment variables
- A strong JWT secret
- A production database
- Proper server configuration

Do not import the demo `seed.sql` data into a production database.

## ⚠️ Current Project Status

- Source files for frontend, backend, and database have been created.
- JavaScript syntax checks passed.
- Small logic tests passed.
- Full end-to-end testing with a real MySQL database has not yet been completed.
- All browser buttons and workflows still need manual testing.
- Somali translations should be reviewed by a native Somali speaker.

The project should be tested locally before production deployment.

## 👩‍💻 Developer

**Project:** Blood Donation Management System – Somaliland

**GitHub:** [huda-saed](https://github.com/huda-saed)

---

*Developed to support better blood donation coordination and hospital-donor communication in Somaliland.*
