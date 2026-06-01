# PrimeTrade — Scalable REST API + Task Manager

A production-ready REST API with **JWT authentication**, **role-based access control (RBAC)**, and a React frontend. Built as a demonstration of scalable backend architecture and secure API design.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose ODM |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Validation | express-validator |
| API Docs | Swagger UI (OpenAPI 3.0) |
| Frontend | React 18, Vite, React Router v6 |
| Security | helmet, cors, express-rate-limit, express-mongo-sanitize |
| Logging | Winston, Morgan |

---

## Project Structure

```
.
├── backend/
│   ├── server.js                   # Entry point & graceful shutdown
│   ├── src/
│   │   ├── app.js                  # Express app (middleware, routes, error handling)
│   │   ├── config/
│   │   │   ├── db.js               # MongoDB connection
│   │   │   └── swagger.js          # OpenAPI 3.0 spec
│   │   ├── controllers/
│   │   │   ├── authController.js   # register, login, refresh, logout, me
│   │   │   └── taskController.js   # CRUD + admin endpoints
│   │   ├── middleware/
│   │   │   ├── auth.js             # JWT verification (protect)
│   │   │   ├── roleCheck.js        # RBAC (authorize)
│   │   │   ├── validate.js         # express-validator error runner
│   │   │   └── errorHandler.js     # Central error handler
│   │   ├── models/
│   │   │   ├── User.js             # User schema (bcrypt hook, toJSON strip)
│   │   │   └── Task.js             # Task schema (indexes)
│   │   ├── routes/v1/
│   │   │   ├── auth.js             # /api/v1/auth/*
│   │   │   └── tasks.js            # /api/v1/tasks/*
│   │   ├── validators/
│   │   │   ├── authValidator.js
│   │   │   └── taskValidator.js
│   │   └── utils/
│   │       ├── AppError.js         # Operational error class
│   │       ├── catchAsync.js       # Async error wrapper
│   │       └── logger.js           # Winston logger
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx                 # Routes
    │   ├── context/AuthContext.jsx # Global auth state + token storage
    │   ├── services/api.js         # Axios + auto-refresh interceptor
    │   └── components/
    │       ├── Auth/               # Login, Register
    │       ├── Dashboard/          # Dashboard, TaskList, TaskModal
    │       └── common/             # Navbar, ProtectedRoute, Alert
    └── vite.config.js              # Proxy → backend
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas))

### 1. Clone & configure

```bash
git clone <repo-url>
cd primetrade

# Backend environment
cp backend/.env.example backend/.env
# Edit backend/.env — set MONGODB_URI and strong JWT secrets
```

### 2. Install & run backend

```bash
cd backend
npm install
npm run dev        # starts on http://localhost:5000
```

API docs: **http://localhost:5000/api/docs**  
Health check: **http://localhost:5000/health**

### 3. Install & run frontend

```bash
cd frontend
npm install
npm run dev        # starts on http://localhost:5173
```

---

## API Endpoints

### Auth — `/api/v1/auth`

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | `/register` | — | — | Register new user |
| POST | `/login` | — | — | Login, receive JWT tokens |
| POST | `/refresh` | — | — | Refresh access token |
| POST | `/logout` | ✅ | any | Invalidate refresh token |
| GET | `/me` | ✅ | any | Get own profile |
| GET | `/users` | ✅ | admin | List all users (paginated) |
| PATCH | `/users/:id/role` | ✅ | admin | Update user role |

### Tasks — `/api/v1/tasks`

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/` | ✅ | any | Get tasks (own / all for admin) |
| POST | `/` | ✅ | any | Create task |
| GET | `/:id` | ✅ | any | Get task by ID |
| PATCH | `/:id` | ✅ | any | Update task |
| DELETE | `/:id` | ✅ | any | Delete task |
| GET | `/admin/all` | ✅ | admin | All tasks across all users |

### Query parameters for `GET /tasks`
- `status` — `todo` | `in-progress` | `done`
- `priority` — `low` | `medium` | `high`
- `page`, `limit` — pagination (default: 1, 20)

---

## Database Schema

### Users collection
```
_id, name, email (unique), password (bcrypt hash), role (user|admin),
refreshToken (hashed, select:false), isActive, createdAt, updatedAt
```

### Tasks collection
```
_id, title, description, status (todo|in-progress|done),
priority (low|medium|high), owner (→ User), createdAt, updatedAt

Indexes:
  { owner: 1, status: 1 }        — filtered queries
  { owner: 1, createdAt: -1 }    — sorted listing
```

---

## Security Practices

- **Passwords** hashed with bcrypt (12 salt rounds)
- **JWT** access tokens (7d) + refresh tokens (30d) with rotation
- **Helmet** sets secure HTTP headers
- **Rate limiting** — 20 req/15 min on auth routes, 200 req/15 min globally
- **MongoDB operator injection** prevention via `express-mongo-sanitize`
- **Input validation** on all write endpoints via `express-validator`
- **Password never returned** — `select: false` on schema + `toJSON` strip
- **CORS** restricted to configured frontend origin
- **JSON body limit** capped at 10 KB

---

## Scalability Notes

### Current Architecture
Single-process Node.js + MongoDB. Sufficient for thousands of concurrent users with horizontal scaling.

### Scaling to Production

#### Horizontal Scaling
```
Load Balancer (Nginx / AWS ALB)
        │
  ┌─────┴──────┐
  API Node 1   API Node 2   ...   API Node N
        │
  MongoDB Atlas (replica set)
```
- Stateless API (JWT-based) — any instance serves any request.
- Use PM2 cluster mode or Kubernetes pods for multi-core utilization.

#### Caching (Redis)
- Cache user profiles, task lists, and role lookups in Redis to reduce DB round-trips.
- Session blacklist for immediate JWT revocation.
- Use `ioredis` with connection pooling.

#### Microservices Path
Split by domain when team/load demands it:
- `auth-service` — handles tokens, user CRUD
- `task-service` — CRUD, notifications
- `notification-service` — emails, webhooks
- API Gateway (Kong / AWS API GW) routes traffic and handles rate limiting centrally.

#### Database Scaling
- **Read replicas** for heavy read workloads (report queries).
- **Sharding** by `owner` field when task collection grows beyond single-node capacity.
- **TTL indexes** to auto-expire `done` tasks older than N days.

#### Message Queue (future)
For async work (email on register, export CSV, batch deletes):
- Use **BullMQ** (Redis-backed) or **AWS SQS**.

#### Observability
- **Structured logging** already in place (Winston JSON in production).
- Add **Prometheus / Grafana** for metrics.
- **Sentry** for error tracking.
- **OpenTelemetry** for distributed tracing across microservices.

#### Docker Deployment
```bash
docker-compose up --build
```
(see `docker-compose.yml` in root)

---

## API Documentation

Interactive Swagger UI: **http://localhost:5000/api/docs**

Raw OpenAPI JSON: **http://localhost:5000/api/docs.json**

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/primetrade_db` |
| `JWT_SECRET` | Access token secret | — |
| `JWT_EXPIRES_IN` | Access token TTL | `7d` |
| `JWT_REFRESH_SECRET` | Refresh token secret | — |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `30d` |
| `CLIENT_URL` | Frontend origin for CORS | `http://localhost:5173` |

> ⚠️ **Never commit `.env` to source control.** Copy from `.env.example` and use strong random secrets in production.
