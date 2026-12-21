# Watchtower

![CI](https://github.com/jayants19/watchtower/actions/workflows/ci.yml/badge.svg)

**A lightweight log aggregator with live dashboards and anomaly alerting, built with the MERN stack.**
Apps send logs to one API; Watchtower stores them, shows them live, and raises an alert when a service starts behaving unusually.

## The problem

Small teams often have logs scattered across services and find out about failures from users, not from their tools. Platforms like Grafana, Splunk and Datadog solve this, but they are heavy to set up or costly for a small team. Watchtower is a self-hosted alternative that starts with one command (`docker compose up`) and covers the essentials: collect, search, visualize, alert.

## Features

- **Log ingestion API** with validation (service, level, message, optional timestamp and metadata)
- **Log explorer:** filter by service, level and time range, search message text, sort, paginate
- **Dashboard:** total logs, error rate, errors over time, logs by level, error-ranked services
- **Alert rules:** "N logs of these levels from a service within M minutes", managed from the UI (create, enable/disable, delete) with a cooldown to avoid alert storms
- **Anomaly detection (z-score):** compares each service's last 5 minutes of errors with its own previous 2 hours and flags statistically unusual spikes, with no rule needed
- **Live updates** over Socket.io: new logs and alerts appear instantly, with a Live / Reconnecting indicator
- **Acknowledge workflow** for alerts, with an open-alerts badge
- **Log generator script** to seed history, stream live traffic, or trigger an error burst
- **One-command setup** with Docker Compose, plus automated tests and CI

## Screenshots

| Dashboard | Logs |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Logs](docs/screenshots/logs.png) |

| Alerts | Rules |
|---|---|
| ![Alerts](docs/screenshots/alerts.png) | ![Rules](docs/screenshots/rules.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB (Mongoose) |
| Backend | Node.js, Express, express-validator, Socket.io |
| Frontend | React (Vite), Recharts, socket.io-client |
| Testing | Jest and Supertest (API), Vitest and React Testing Library (UI), mongodb-memory-server |
| DevOps | Docker, Docker Compose, nginx, GitHub Actions |
| AI tooling | Code0 (VS Code extension) |

## Architecture

```mermaid
flowchart LR
  A[Your apps / generator script] -->|POST /api/logs| S[Express API]
  S --> M[(MongoDB)]
  S -->|evaluate rules| R[Alert service]
  T[Anomaly detector, every 15s] --> M
  R --> M
  S -. log:new / alert:new .-> W[Socket.io]
  W -. push .-> C[React dashboard]
  C -->|REST: logs, stats, rules, alerts| S
```

**Request flow:** route → validator → controller → model, with one central error handler. Alert rules are checked when a relevant log arrives (cooldown first, then a windowed count). The anomaly detector runs on a timer.

**Key decisions**
- Compound index on `service + level + timestamp` serves the filter queries.
- The stats endpoint uses one `$facet` aggregation (by level, by service, timeline) and fills empty time buckets so charts have no gaps.
- Socket events carry minimal data and the client refetches, with a throttled refetch (max once per second) so bursts don't flood the UI.
- Alerts copy the rule's settings, so they stay readable after a rule is edited or deleted.

## Project structure

```
watchtower/
├── server/            Express API (models, routes, controllers, services, tests)
├── client/            React app (pages, components, hooks, tests)
├── scripts/           Log generator (seed, stream, burst)
├── docs/screenshots/
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Setup and installation

**Option A: Docker (recommended)**

Requires Docker Desktop.

```bash
git clone https://github.com/jayants19/watchtower.git
cd watchtower
docker compose up --build
```

**Option B: Run locally**

Requires Node.js 20+ and a MongoDB instance (local or Atlas).

```bash
git clone https://github.com/jayants19/watchtower.git
cd watchtower

cd server
npm install
cp .env.example .env        # set MONGO_URI if needed
cd ../client
npm install
```

## Running the application

**Docker:** open **http://localhost:8080**.

**Locally:** use two terminals.

```bash
# terminal 1
cd server && npm run dev        # API on http://localhost:5000

# terminal 2
cd client && npm run dev        # UI on http://localhost:5173
```

**Load demo data** (any Node 18+ terminal, from the project root):

```bash
node scripts/generate-logs.js seed                      # 24h of history with an incident
node scripts/generate-logs.js stream --rate 5           # live traffic (Ctrl+C to stop)
node scripts/generate-logs.js burst --service payment-api --count 10   # error burst
```

**Try the alerts:**
1. Open the **Alerts** tab and create a rule: service `payment-api`, threshold 5, window 5 min.
2. Run the `burst` command above.
3. The alert appears instantly. For an anomaly alert, burst on a service with a quiet history and wait about 15 seconds.

## Tests

```bash
cd server && npm test     # API and service tests (in-memory MongoDB)
cd client && npm test     # component and API-helper tests
```

Both suites run in GitHub Actions on every push.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/logs` | Ingest a log (validated) |
| GET | `/api/logs` | List logs (service, level, from, to, q, order, page, limit) |
| GET | `/api/logs/services` | Distinct service names |
| GET | `/api/stats?hours=24` | Dashboard summary, levels, services, timeline |
| GET / POST | `/api/rules` | List or create alert rules |
| PUT / DELETE | `/api/rules/:id` | Update or delete a rule |
| GET | `/api/alerts` | List alerts (status, page, limit) with open count |
| PATCH | `/api/alerts/:id/acknowledge` | Acknowledge an alert |

Socket events: `log:new`, `alert:new`, `alert:updated`.

## AI development experience (Code0)

I used the Code0 VS Code extension for codebase understanding, code review, test ideas and debugging checks. I treated every suggestion as a draft: I read it, ran it, and tried to break it before keeping it. The full log is in [CODE0_LOG.md](CODE0_LOG.md).

### Code0 tasks

**1. Reviewing the alert service for race conditions**
- **How Code0 helped:** reviewed `alertService.js` for race conditions and edge cases.
- **What I verified myself:** sent 10 simultaneous error logs and confirmed only one alert was created; all tests passed.
- **Outcome:** kept the per-rule serialization, cooldown check and window-boundary logic. It protects a single server process only, so multi-instance safety is listed under known limitations.

**2. Understanding why the z-score needs a standard-deviation floor**
- **How Code0 helped:** explained why a zero-variance baseline breaks the z-score.
- **What I verified myself:** removed `MIN_STD` and saw the zero-variance test fail with `Infinity`, then restored it.
- **Outcome:** the floor keeps scores finite, so anomaly alerts and the UI stay safe.

**3. Edge-case tests for `GET /api/logs`**
- **How Code0 helped:** suggested extra edge cases for filters, search and pagination.
- **What I verified myself:** broke the filter logic on purpose and confirmed the tests failed, then restored it.
- **Outcome:** kept 8 tests for the endpoint, and escaped regex input before building search queries.

**4. Component tests for `AlertList` (mutation check)**
- **How Code0 helped:** proposed tests for the alert list and explained what each proves.
- **What I verified myself:** removed the Acknowledge-button condition on purpose; the new test failed; I reverted it and it passed.
- **Outcome:** added `AlertList.test.jsx` covering the empty state, the Acknowledge button on open alerts, and no button on acknowledged alerts.

**5. Reviewing the Dockerfiles and Compose file**
- **How Code0 helped:** reviewed security and image size.
- **What I verified myself:** checked image sizes with `docker images` and confirmed the non-root user with `docker compose exec server whoami`.
- **Outcome:** kept the Alpine base image, production-only install, non-root user and health-check startup order, since they were already lean.

## Why not Grafana, Splunk or Datadog?

They are far more capable and are the right choice at scale. Watchtower targets a smaller need: a self-hosted tool a small team can run in one command and understand end to end. It is also a study in how those systems work: ingestion, indexing, aggregation, alert evaluation and live delivery.

## Known limitations

- **Scale:** logs are written directly to MongoDB. A high-volume setup would put a queue in front of ingestion and shard or partition storage.
- **Alert evaluation** runs inside the ingestion request. Under heavy load it should move to a background worker. The per-rule serialization is per process; multiple server instances would need an atomic database check.
- **Socket.io** runs on one server instance. Several replicas would need the Redis adapter.
- **Anomaly detection** assumes roughly stable traffic, uses a simple z-score, and can flag a brand-new service on its first burst of errors. Real systems use seasonality-aware models.
- **Detection delay:** anomalies are checked every 15 seconds, so alerts can lag by up to that long.
- **No authentication:** anyone who can reach the API can send logs or view data. API keys per service and user login are the next steps.
- **No retention policy:** old logs are never deleted (a TTL index would fix this).
- **Test gaps:** no browser end-to-end tests, and the polling fallbacks and charts are not unit tested.
- **Docker MongoDB** runs without credentials and is not exposed to the host, which is fine for local use only.

## Future improvements

API keys per service, TTL retention, email or Slack notifications, saved searches, role-based access.

## Author

Jayant Sirurmath