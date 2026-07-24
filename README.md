# Project Management App

Full-stack project management application with authentication, projects, and a Kanban task board.

- **Client**: React 19 + Vite + TypeScript
- **Server**: Node.js + Express 5 + TypeScript
- **Storage**: In-memory (development)

---

## Setup

### Prerequisites

- Node.js 18+
- npm

### Install dependencies

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### Environment

Create `server/.env`:

```
JWT_SECRET=your-secret-key
PORT=3001
```

### Run

Open two terminals:

```bash
# Terminal 1 — API server (port 3001)
cd server
npm run dev

# Terminal 2 — Vite dev server (port 5173)
cd client
npm run dev
```

The Vite dev server proxies `/api` requests to `localhost:3001`.

---

## Folder Structure

```
├── shared/
│   └── types.ts               # Shared TypeScript types (User, Task, Project, DTOs)
│
├── server/
│   ├── .env                    # JWT_SECRET, PORT
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts            # Express entry point, mounts routers
│       ├── middleware/
│       │   └── auth.ts         # JWT Bearer verification middleware
│       ├── routes/
│       │   ├── auth.ts         # POST /register, POST /login, GET /me
│       │   ├── projects.ts     # CRUD /api/projects
│       │   └── tasks.ts        # CRUD /api/projects/:id/tasks + /api/tasks/:taskId
│       └── utils/
│           └── inMemoryStore.ts # In-memory arrays + CRUD operations
│
├── client/
│   ├── vite.config.ts          # Proxy /api → localhost:3001
│   ├── tsconfig.app.json       # Includes ../shared
│   └── src/
│       ├── main.tsx            # React entry point
│       ├── App.tsx             # Routes, ErrorBoundary, AuthProvider, ToastProvider
│       ├── index.css           # All styles (auth, dashboard, kanban, responsive)
│       ├── api/
│       │   ├── client.ts       # ApiClient class (fetch wrapper + JWT injection)
│       │   ├── auth.ts         # Auth API calls
│       │   ├── projects.ts     # Projects API calls
│       │   └── tasks.ts        # Tasks API calls
│       ├── context/
│       │   ├── AuthContext.tsx  # useReducer auth state, login/register/logout
│       │   └── ToastContext.tsx # Toast notification provider
│       ├── hooks/
│       │   ├── useAuth.ts      # Auth context wrapper
│       │   └── useTaskFilters.ts # Combined filter logic (search, status, assignee, priority, date range)
│       ├── types/
│       │   └── index.ts        # Client-side types mirroring backend DTOs
│       ├── components/
│       │   ├── ErrorBoundary.tsx    # Catches runtime errors, shows recovery UI
│       │   ├── ProtectedRoute.tsx   # Auth guard redirect
│       │   ├── Modal.tsx            # <dialog>-based modal
│       │   ├── ConfirmDialog.tsx    # Confirm/cancel with danger variant
│       │   ├── Skeleton.tsx         # Shimmer loading placeholders
│       │   ├── EmptyState.tsx       # Icon + title + optional CTA
│       │   ├── CreateProjectModal.tsx
│       │   ├── CreateTaskModal.tsx
│       │   ├── FilterBar.tsx        # Search, status, assignee, priority, date range filters
│       │   ├── KanbanBoard.tsx      # Groups tasks by status via useMemo
│       │   ├── KanbanColumn.tsx     # Single column with task count
│       │   ├── TaskCard.tsx         # Card with priority badge, assignee, due date
│       │   └── TaskDrawer.tsx       # Side panel: view, edit, delete, status change
│       └── pages/
│           ├── Login.tsx
│           ├── Register.tsx
│           ├── Dashboard.tsx        # Project cards + stats + progress bars + My Tasks
│           └── ProjectDetail.tsx    # Kanban board + filters + task drawer
```

---

## API Endpoints

All endpoints return `ApiResponse<T>`:

```json
{ "success": true, "message": "...", "data": T }
```

### Auth

| Method | Path | Body | Auth | Description |
|--------|------|------|------|-------------|
| POST | `/api/auth/register` | `{ name, email, password }` | No | Create account, returns JWT |
| POST | `/api/auth/login` | `{ email, password }` | No | Login, returns JWT |
| GET | `/api/auth/me` | — | Yes | Get current user |

### Projects

| Method | Path | Body | Auth | Description |
|--------|------|------|------|-------------|
| GET | `/api/projects` | — | Yes | List user's projects |
| GET | `/api/projects/:id` | — | Yes | Get project with members |
| POST | `/api/projects` | `{ name, description? }` | Yes | Create project |
| PATCH | `/api/projects/:id` | `{ name?, description? }` | Yes | Update project (owner only) |
| DELETE | `/api/projects/:id` | — | Yes | Delete project + members + tasks (owner only) |

### Tasks

| Method | Path | Body | Auth | Description |
|--------|------|------|------|-------------|
| GET | `/api/projects/:id/tasks` | Query: `?status=&assigneeId=` | Yes | List tasks for project |
| POST | `/api/projects/:id/tasks` | `{ title, description?, status?, priority?, assigneeId?, dueDate? }` | Yes | Create task |
| PATCH | `/api/tasks/:taskId` | `{ title?, description?, status?, priority?, assigneeId?, dueDate? }` | Yes | Update task |
| PATCH | `/api/tasks/:taskId/status` | `{ status }` | Yes | Update task status only |
| DELETE | `/api/tasks/:taskId` | — | Yes | Delete task |

---

## Design Decisions

### Architecture

- **Shared types** (`shared/types.ts`) consumed by both client and server via relative imports, eliminating type drift between API and UI
- **In-memory store** for fast iteration; `deleteProject` cascades to remove associated members and tasks
- **Express 5** with TypeScript; `req.params.id` typed as `string | string[]` (Express 5 types), requires `as string` casts

### Client State

- **`useReducer` + `useContext`** for auth state (AuthContext) — dispatches AUTH_SUCCESS, LOGOUT, SET_LOADING
- **`useMemo`** for computed values: task grouping by status, filter results, project stats, My Tasks list
- **`useTaskFilters()`** custom hook: all filter logic in one place, combined AND filtering, debounced search
- **Optimistic updates**: task create/delete/status-change/update update local state immediately without refetching

### Authentication

- JWT stored in `localStorage`, injected via `ApiClient` class on every request
- Auth context rehydrates on app load by calling `GET /api/auth/me`
- `ProtectedRoute` component redirects to login if not authenticated

### UI Patterns

- **`<dialog>` element** for modals (native browser support, backdrop, focus trap)
- **ErrorBoundary** catches runtime React errors with a "Try Again" recovery button
- **Toast notifications** via ToastContext — auto-dismiss after 4 seconds, click to dismiss early
- **Inline field validation** with red borders and error messages on all forms (Login, Register, CreateProject, CreateTask, TaskDrawer edit)
- **Responsive layout**: 4-column Kanban on desktop → 2-column on tablet → 1-column on phone; filter bar stacks vertically on small screens; drawer goes full-width on mobile

### Forms

- Every form uses `noValidate` and custom validation before submission
- Field errors clear on change (`setFieldErrors({})` in onChange)
- Server errors shown as banner errors; field errors shown inline below inputs
- All buttons disabled while submitting with "Creating..." / "Saving..." / etc. labels

### Styling

- Single `index.css` file — no CSS modules or preprocessors
- CSS custom properties not used (kept simple for project scope)
- Mobile-first responsive via `@media (max-width: 768px)` and `@media (max-width: 480px)`
