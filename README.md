# BugTrail — Smart Bug Tracking & QA Management Platform

BugTrail is a full-stack **MERN** bug tracking and QA management platform built for the **Frigga Cloud Software Developer Intern** assessment. It provides role-based workflows for **Admins**, **Testers**, and **Developers**, backed by real **MongoDB Atlas** aggregations, **JWT authentication**, full bug lifecycle tracking, comments, activity history, and a responsive SaaS interface.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB Atlas + Mongoose ODM |
| **Backend** | Node.js, Express.js, JWT, bcryptjs, express-validator, Helmet, CORS, Rate Limit |
| **Frontend** | React 18, Vite, Tailwind CSS v4, React Router v6, Axios, Recharts, Lucide Icons |
| **Testing** | Node.js Test Runner (`node:test`), Supertest, MongoDB Memory Server |

---

## Key Features

1. **Authentication & Session Security** — User registration and login with bcrypt password hashing, JWT Bearer auth, automatic 401 session cleanup, and rate-limited auth endpoints.
2. **Role-Based Access Control (Admin, Tester, Developer)** — First user registered becomes `Admin`. Admins manage projects, members, and user roles. Testers triage, assign, verify, reopen, and close bugs. Developers self-assign unassigned issues and transition assigned bugs through development statuses.
3. **Real-Time QA Dashboard** — KPI cards, 14-day reported vs. resolved trend line chart, status donut chart, priority bar chart, project health bars, priority queue, assignee workload bars, and recent activity feed — all powered by live MongoDB aggregation pipelines.
4. **Project Management** — Full CRUD for projects with unique uppercase keys (e.g. `CLD`), accent colors, member assignment, archiving, cascade deletion, and automatic per-project bug counts.
5. **Complete Bug CRUD & QA Fields** — Atomic sequential bug keys (`CLD-1`, `CLD-2`, ...), title, description, steps to reproduce, expected vs. actual behavior, environment, severity, priority, status, labels, and due dates.
6. **Bug Assignment** — Inline assignment dropdowns in the bug table, detail sidebar assignment controls, and developer self-assignment for unassigned issues.
7. **Status & Priority Management** — Table view and Kanban Board view across `open`, `in_progress`, `in_review`, `resolved`, `closed`, and `reopened` statuses with RBAC enforcement.
8. **Search, Multi-Filtering & Pagination** — Server-side search across keys, titles, descriptions, labels, and environments; combined filters for project, status, priority, severity, assignee (`me` / `unassigned` / user), sorting, and pagination.
9. **Comments & Activity History** — Threaded bug comments with author/admin deletion and automatic chronological activity logs capturing creation, edits, status/priority/severity transitions, assignments, and comments.
10. **Responsive SaaS UI** — Clean indigo/slate design system with collapsible mobile drawer, modals, confirmation dialogs, toast notifications, loading states, and empty states.
11. **Backend Validation & Error Handling** — `express-validator` schemas on every write endpoint plus centralized Express error middleware for Mongoose `CastError`, `ValidationError`, duplicate keys (`11000`), and JWT errors.
12. **Automated Testing** — End-to-end API integration tests running against a real MongoDB engine via `mongodb-memory-server`.

---

## Project Structure

```
BugTrail/
├── package.json              # Root scripts (install:all, dev, build, test, seed)
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── app.js            # Express app setup
│   │   ├── server.js         # Entry point & graceful shutdown
│   │   ├── config/db.js      # MongoDB Atlas connection
│   │   ├── models/           # User, Project, Bug, Comment, Activity, Counter
│   │   ├── controllers/      # auth, project, bug, comment, dashboard
│   │   ├── middleware/       # auth (protect/authorize), validate, errorHandler
│   │   ├── validators/       # express-validator rules
│   │   ├── routes/           # REST API routes
│   │   ├── utils/            # jwt, asyncHandler, ApiError, activityLogger, bugKey
│   │   └── scripts/seed.js   # Optional CLI seed script for evaluation
│   └── tests/api.test.js     # Integration test suite
└── client/
    ├── .env.example
    ├── vite.config.js        # Dev server proxy to :5000
    └── src/
        ├── api/client.js     # Axios instance + JWT interceptor
        ├── context/          # AuthContext, ToastContext
        ├── components/       # Layout, Modals, Badges, StatCard, Spinner, EmptyState
        ├── pages/            # Login, Register, Dashboard, Bugs, BugDetail, Projects, ProjectDetail, Team
        └── utils/format.js   # Badge styles, date helpers, constants
```

---

## Role Permissions Matrix

| Action | Admin | Tester | Developer |
| --- | :---: | :---: | :---: |
| View dashboard, projects, bugs, team | Yes | Yes | Yes |
| Manage user roles / active status | Yes | No | No |
| Create / edit / archive / delete projects | Yes | No | No |
| Report new bugs | Yes | Yes | Yes |
| Edit bug details | Yes | Yes | Reporter / Assignee |
| Assign / reassign bugs to anyone | Yes | Yes | Self-assign unassigned |
| Move assigned bug to `open`/`in_progress`/`in_review`/`resolved` | Yes | Yes | Yes |
| Move bug to `closed` / `reopened` | Yes | Yes | No |
| Delete bug | Yes | Reporter only | Reporter only |
| Post comments | Yes | Yes | Yes |
| Delete comments | Any | Own only | Own only |

---

## Setup & Local Development

### 1. Prerequisites
- Node.js 18+ (tested on Node 24)
- npm 9+
- A **MongoDB Atlas** cluster (free M0 tier works great)

### 2. Install Dependencies
```bash
npm run install:all
npm install
```

### 3. Configure Environment Variables
Copy `server/.env.example` to `server/.env`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/bugtrail?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ALLOW_ADMIN_REGISTRATION=false
```

Generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

In MongoDB Atlas:
1. Create a database user under **Database Access**.
2. Allow your IP (or `0.0.0.0/0` for dev) under **Network Access**.
3. Copy your connection string (`Drivers -> Node.js`) into `MONGODB_URI`.

### 4. (Optional) Seed Sample Data into Atlas
The application runtime **never** uses fake data. If you want sample projects, users, bugs, and comments populated into your real Atlas database for quick demoing:
```bash
npm run seed
```
Seeded sample accounts (password for all: `Password123!`):
- Admin: `admin@bugtrail.dev`
- Tester: `tester@bugtrail.dev`
- Developer: `rohan@bugtrail.dev`
- Developer: `sneha@bugtrail.dev`

### 5. Run Backend & Frontend
```bash
npm run dev
```
- Backend API: `http://localhost:5000` (health check: `GET /api/health`)
- Frontend App: `http://localhost:5173` (proxies `/api` to port `5000`)

---

## REST API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API & MongoDB connection health |
| `GET` | `/api/auth/config` | Public | Non-sensitive signup config |
| `POST` | `/api/auth/register` | Public | Register user (first user becomes Admin) |
| `POST` | `/api/auth/login` | Public | Login and receive JWT |
| `GET` | `/api/auth/me` | Auth | Current authenticated user |
| `GET` | `/api/auth/users` | Auth | Team directory with live bug stats |
| `PATCH` | `/api/auth/users/:id` | Admin | Update user role, title, or active status |
| `GET` | `/api/projects` | Auth | List projects with bug counts |
| `GET` | `/api/projects/:id` | Auth | Project detail, breakdowns, recent activity |
| `POST` | `/api/projects` | Admin | Create project |
| `PUT` | `/api/projects/:id` | Admin | Update / archive project & members |
| `DELETE` | `/api/projects/:id` | Admin | Cascade delete project and its bugs |
| `GET` | `/api/bugs` | Auth | List bugs (search, filter, sort, paginate) |
| `POST` | `/api/bugs` | Auth | Create bug with sequential key |
| `GET` | `/api/bugs/:id` | Auth | Bug detail + comments + activity history |
| `PUT` | `/api/bugs/:id` | Auth/RBAC | Update bug fields |
| `PATCH` | `/api/bugs/:id/status` | Auth/RBAC | Transition bug status |
| `PATCH` | `/api/bugs/:id/assign` | Auth/RBAC | Assign / unassign bug |
| `DELETE` | `/api/bugs/:id` | Admin/Reporter | Delete bug + comments + activity |
| `GET` | `/api/bugs/:id/comments` | Auth | List bug comments |
| `POST` | `/api/bugs/:id/comments` | Auth | Add comment |
| `DELETE` | `/api/bugs/:id/comments/:commentId` | Admin/Author | Delete comment |
| `GET` | `/api/dashboard/stats` | Auth | Live MongoDB aggregation statistics |

---

## Testing & Production Build

Run the backend integration test suite (uses an isolated real MongoDB Memory Server — no Atlas credentials required):
```bash
npm test
```

Build the React frontend for production:
```bash
npm run build
```

---

## Deployment Checklist
- **Backend**: Deploy `server/` to Render, Railway, or Fly.io with `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` pointing to your deployed frontend URL.
- **Frontend**: Deploy `client/` to Vercel or Netlify with `VITE_API_URL` set to your deployed backend URL (e.g. `https://bugtrail-api.onrender.com`).
