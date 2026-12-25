# FixFlow – Smart Campus Issue Reporting and Resolution Platform

FixFlow is a full-stack MERN application built to centralize campus maintenance reporting, triage, technician dispatch, and resolution tracking with full role-based accountability.

---

## 1. Problem Statement

Students frequently encounter campus infrastructure issues such as broken classroom projectors, damaged furniture, Wi-Fi outages, water leaks, and electrical faults. Without a centralized workflow, complaints are lost across emails or informal chats, duplicate reports pile up, students lack visibility into repair progress, and administrators cannot measure resolution performance.

FixFlow solves this by giving **Students**, **Technicians**, and **Administrators** dedicated workspaces backed by transparent priority calculation, duplicate detection, status transition enforcement, and analytics.

---

## 2. Main Features

- **JWT Authentication & Role-Based Access Control (RBAC):** Secure password hashing (`bcryptjs`), stateless JWT verification, active-account checks, and backend-enforced role permissions (`student`, `technician`, `admin`).
- **Structured Issue Reporting + Image Uploads:** Categorized reporting (`Electricity`, `Water Supply`, `Internet/Wi-Fi`, `Classroom Equipment`, `Furniture`, `Cleanliness`, `Other`) with campus building, room/location, severity, and Cloudinary image uploads.
- **Duplicate Complaint Detection:** Before submitting a new issue, FixFlow compares category, building, and normalized title tokens against active complaints and lets students support an existing issue (`+1`) instead of creating duplicates.
- **Atomic Issue Upvoting:** One vote per student per issue, enforced via MongoDB atomic `$addToSet` / `$pull` operators.
- **Transparent Priority Calculation:** Deterministic scoring combining issue severity, supporter count, and elapsed time open into `Low`, `Medium`, `High`, or `Critical` (plus manual Admin priority overrides).
- **Validated Issue Lifecycle:** Enforces `Reported → Assigned → In Progress → Resolved → Closed` on the backend, with activity history logs, technician work notes, resolution proof uploads, student confirmation, and issue reopening with a required reason.
- **Notifications:** Persistent notifications stored in MongoDB and delivered via REST APIs + Socket.IO real-time events for issue creation, assignment, status changes, resolution, and reopening.
- **Post-Resolution Feedback:** Students submit 1–5 star ratings and comments after resolution, with a database unique index preventing duplicate feedback within the same resolution cycle.
- **Admin Analytics Dashboard:** Live Recharts visualizations for category distribution and priority breakdown, average resolution time, reopened count, feedback average, and recent activity feed.

---

## 3. User Roles & Permissions

| Role | Capabilities |
| :--- | :--- |
| **Student** | Register & log in, view personal dashboard, report issues with images, view duplicate suggestions, browse/search/filter issues, upvote/unvote, track activity timelines, confirm resolution (`Closed`), reopen resolved/closed issues with a reason, and submit 1–5 feedback. |
| **Technician** | View assigned issues and task counts, inspect issue descriptions and photos, add work progress notes, transition assigned tasks (`Assigned → In Progress → Resolved`), and upload resolution proof images. |
| **Admin** | View analytics dashboard, browse all issues and reopened complaints, assign/reassign technicians, override issue priorities, and manage registered users, roles, and active status. |

---

## 4. Technology Stack

- **Frontend:** React 18 (Vite), JavaScript (ES6+), Tailwind CSS, React Router DOM, Axios, Recharts, React Hot Toast, Lucide React, Socket.IO Client
- **Backend:** Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, Multer, Cloudinary, Socket.IO, Helmet, CORS, Morgan
- **Database:** MongoDB Atlas

---

## 5. Application Architecture

```text
fixflow/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Reusable UI badges, cards, dialogs, spinners
│       ├── context/         # AuthContext & NotificationContext (API + Socket.IO)
│       ├── hooks/           # useAuth, useNotifications
│       ├── layouts/         # Responsive DashboardLayout with role sidebar
│       ├── pages/           # Login, Register, Student/Tech/Admin dashboards & detail views
│       ├── routes/          # ProtectedRoute role guards
│       ├── services/        # Axios client & API service modules
│       └── utils/           # Palette badges, date helpers, error extraction
├── server/                  # Express REST API + Socket.IO backend
│   ├── src/
│   │   ├── config/          # Environment loader, MongoDB connection, Cloudinary setup
│   │   ├── controllers/     # Thin HTTP request/response handlers
│   │   ├── middleware/      # JWT protect, RBAC authorize, validation, Multer, central error handler
│   │   ├── models/          # Mongoose schemas: User, Issue, Notification, Feedback
│   │   ├── routes/          # Modular Express route definitions
│   │   ├── services/        # Business logic: auth, issue lifecycle, priority, duplicates, admin, uploads
│   │   ├── utils/           # ApiError, domain constants, seed script
│   │   ├── validators/      # express-validator rules
│   │   ├── app.js           # Express middleware & routes configuration
│   │   └── server.js        # HTTP server, MongoDB init, Socket.IO setup
│   └── tests/               # Node test runner unit & API integration tests
├── screenshots/             # Application screenshots for documentation
├── .gitignore
└── README.md
```

---

## 6. Database Models

1. **`User`**: `name`, `email` (unique), `password` (bcrypt hashed, `select: false`), `role` (`student | technician | admin`), `department`, `phone`, `isActive`, timestamps.
2. **`Issue`**: `title`, `normalizedTitle`, `description`, `category`, `building`, `location`, `severity`, `priority`, `priorityScore`, `priorityOverriddenByAdmin`, `status`, `createdBy` (`User`), `assignedTo` (`User`), `assignedAt`, `resolvedAt`, `closedAt`, `images[]`, `resolutionEvidence[]`, `workNotes[]`, `upvoters[]`, `upvoteCount`, `resolutionCycle`, `reopenInfo`, `activityHistory[]`, timestamps.
3. **`Notification`**: `recipient` (`User`), `issue` (`Issue`), `type`, `title`, `message`, `isRead`, `readAt`, timestamps.
4. **`Feedback`**: `issue` (`Issue`), `student` (`User`), `technician` (`User`), `resolutionCycle`, `rating` (1–5), `comment`, timestamps. Enforces a unique compound index on `{ issue, student, resolutionCycle }`.

---

## 7. REST API Documentation

Base URL: `http://localhost:5000/api`

### Health
- `GET /health` — API health check

### Authentication
- `POST /auth/register` — Register a student account (`role` is always enforced as `student`)
- `POST /auth/login` — Authenticate and receive JWT token
- `GET /auth/me` — Get current authenticated user *(Auth)*

### Issues
- `POST /issues/check-duplicates` — Suggest similar active issues before creation *(Auth)*
- `GET /issues` — List issues with `page`, `limit`, `status`, `category`, `priority`, `severity`, `building`, `search`, `mine`, `reopened`, `sort` *(Auth)*
- `POST /issues` — Create issue with optional `images` multipart files *(Student, Admin)*
- `GET /issues/:id` — Get full issue details, timeline, and feedback *(Auth)*
- `PUT /issues/:id` — Update issue details *(Reporter while `Reported`, or Admin)*
- `DELETE /issues/:id` — Delete issue *(Reporter while `Reported`, or Admin)*
- `POST /issues/:id/upvote` — Toggle upvote on an issue *(Student)*
- `POST /issues/:id/assign` — Assign technician (`Reported`/`Assigned` → `Assigned`) *(Admin)*
- `PATCH /issues/:id/status` — Transition issue status (`In Progress`, `Resolved`, `Closed`) with optional `evidence` files & `note` *(Assigned Technician / Reporter / Admin per transition rules)*
- `POST /issues/:id/notes` — Add technician work progress note *(Assigned Technician, Admin)*
- `POST /issues/:id/reopen` — Reopen `Resolved`/`Closed` issue with required `reason` *(Reporter, Admin)*
- `POST /issues/:id/feedback` — Submit 1–5 rating and comment *(Reporter after resolution)*

### Technician
- `GET /technician/issues` — List assigned issues + task summary stats *(Technician, Admin)*

### Admin
- `GET /admin/dashboard` — Aggregated KPI summary, category/priority distributions, and recent activity *(Admin)*
- `GET /admin/users` — List/filter/search registered users *(Admin)*
- `PATCH /admin/users/:id/role` — Update user role or `isActive` status *(Admin)*
- `PATCH /admin/issues/:id/priority` — Manually override issue priority *(Admin)*

### Notifications
- `GET /notifications` — List recent notifications and unread count *(Auth)*
- `PATCH /notifications/read-all` — Mark all notifications as read *(Auth)*
- `PATCH /notifications/:id/read` — Mark a single notification as read *(Auth)*

---

## 8. Installation & Running Locally

### Prerequisites
- Node.js v18+ (verified on v22.13.1)
- MongoDB Atlas cluster (or local MongoDB URI)
- Optional: Cloudinary account for live image uploads

### Environment Variables

Create `server/.env` from `server/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/fixflow?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Create `client/.env` from `client/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Install & Run

1. **Install and start Backend (`fixflow/server`):**
   ```powershell
   cd server
   npm install
   npm run seed
   npm run dev
   ```

2. **Install and start Frontend (`fixflow/client`):**
   ```powershell
   cd client
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173` in your browser.

### Seeded Evaluation Accounts (`npm run seed`)
- **Admin:** `admin@fixflow.edu` / `Password@123`
- **Technician 1:** `tech1@fixflow.edu` / `Password@123`
- **Technician 2:** `tech2@fixflow.edu` / `Password@123`
- **Student:** `student@fixflow.edu` / `Password@123`

---

## 9. Testing Instructions

Run the backend automated unit and API integration tests (uses Node's built-in `node:test` runner):

```powershell
cd server
npm test
```

Verify the frontend production bundle builds cleanly:

```powershell
cd client
npm run build
```

You can also test all REST endpoints in **Postman** by importing the routes documented in Section 7, logging in via `POST /api/auth/login`, and setting the Bearer Token in Postman's Authorization tab.

---

## 10. Screenshots

Add captured UI screenshots of the Student, Technician, and Admin dashboards inside the `screenshots/` directory and link them here before final submission:

- `screenshots/student-dashboard.png` *(Pending manual browser capture)*
- `screenshots/report-issue-duplicate-check.png` *(Pending manual browser capture)*
- `screenshots/technician-dashboard.png` *(Pending manual browser capture)*
- `screenshots/admin-analytics.png` *(Pending manual browser capture)*

---

## 11. Deployment Links

- **Frontend (Vercel / Netlify):** *Add URL after deploying `client/`*
- **Backend (Render / Railway):** *Add URL after deploying `server/`*

---

## 12. Known Limitations

- **Cloudinary Image Uploads:** If `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are left blank in `server/.env`, text-only issue reporting works normally, while uploading image attachments returns HTTP `503` with a clear configuration message rather than faking image URLs.
- **Socket.IO Across Serverless Hosting:** Real-time Socket.IO notifications work on persistent Node hosts (Render, Railway, VPS) and degrade cleanly to API-based notification loading on refresh.
- **Code-Splitting:** The Vite production bundle includes Recharts in a single chunk (~817 kB minified); `React.lazy` route splitting can be added if smaller initial bundle chunks are desired.

---

## 13. Engineering & AI-Assisted Development Notes (Code0 Log Template)

Below are three real implementation challenges resolved in FixFlow. If you used **Code0** during your internship workflow, record your exact Code0 prompt in each entry before submission:

### Activity 1: Middleware Ordering for Multipart File Uploads + Validation
- **Development task:** Support optional image uploads alongside validated text fields on `POST /api/issues` and `PATCH /api/issues/:id/status`.
- **Problem encountered:** `express-validator` checks `req.body`, which remains empty on `multipart/form-data` requests if validation runs before `multer` parses the form fields.
- **Prompt given to Code0:** *(Add the exact prompt you used in Code0, if applicable)*
- **Changes implemented:** Placed `uploadImages.array(...)` ahead of `createIssueValidator` / `updateStatusValidator` in `server/src/routes/issueRoutes.js` and handled `MulterError` centrally in `errorMiddleware.js`.
- **Independent review & test:** Verified via `POST /api/issues` integration tests and `vite build` FormData submissions that invalid payloads return `400` and valid payloads persist properly.
- **Final outcome:** Both JSON and multipart requests validate consistently.

### Activity 2: Preventing Duplicate Votes & Multi-Cycle Feedback Collisions
- **Development task:** Enforce one upvote per student per issue and one feedback submission per resolution without blocking feedback after a reopen cycle.
- **Problem encountered:** A naive `{ issue, student }` unique index on `Feedback` would block a student from submitting feedback if their issue was reopened and resolved a second time, while non-atomic array pushes risk duplicate upvotes under concurrent clicks.
- **Prompt given to Code0:** *(Add the exact prompt you used in Code0, if applicable)*
- **Changes implemented:** Used atomic `$addToSet` / `$pull` updates in `issueService.toggleUpvote` and introduced `resolutionCycle` on `Issue` and `Feedback` with a unique compound index `{ issue: 1, student: 1, resolutionCycle: 1 }`.
- **Independent review & test:** Tested in `tests/api.integration.test.js`: duplicate feedback within the same resolution cycle returned `409`, upvote toggle incremented/decremented cleanly, and reopening incremented `resolutionCycle` from `1` to `2`.
- **Final outcome:** Data integrity enforced at both service and MongoDB index levels.

### Activity 3: Catching Frontend API Export Mismatch During Production Build
- **Development task:** Wire `AuthContext` to `authService` for student registration and login.
- **Problem encountered:** Running `vite build` flagged `"registerStudent" is not exported by "src/services/authService.js", imported by "src/context/AuthContext.jsx"`.
- **Prompt given to Code0:** *(Add the exact prompt you used in Code0, if applicable)*
- **Changes implemented:** Updated `client/src/context/AuthContext.jsx` to call `authService.registerUser(payload)` and re-ran `npm run build`.
- **Independent review & test:** Rebuilt the Vite production bundle (`2129` modules transformed, zero missing-export warnings).
- **Final outcome:** Registration flow compiles and bundles cleanly.
