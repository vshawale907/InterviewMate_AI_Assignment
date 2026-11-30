# InterviewMate AI

**InterviewMate AI** is a full-stack MERN + Google Gemini mock interview platform that generates role-specific interview questions, runs timed interactive interview sessions, evaluates candidate answers with structured rubrics, and tracks performance progression over time.

---

## Key Features

- **JWT Authentication & Profile Management**: Secure registration, login, bcrypt password hashing, protected routes, career target role & experience profile, and password rotation.
- **AI Question Generation**: Generates 3–20 tailored questions via Google Gemini across 5 categories (`Technical`, `DSA`, `DBMS`, `OOPS`, `HR`) and 3 difficulty levels (`Easy`, `Medium`, `Hard`) with internal `expectedKeyPoints` hidden from client APIs.
- **Timed Live Interview Session**: One-question-at-a-time runner with per-question countdown timers, auto-save on expiry, `sessionStorage` draft recovery, browser `beforeunload` warning, question navigator, skip flow, and Framer Motion transitions.
- **AI Evaluation & Report**: Single-batch Gemini rubric grading (`technicalCorrectness`, `relevance`, `conceptualUnderstanding`, `communication`), server-side score clamping & deterministic `overallScore` calculation, idempotent report caching, score ring, Recharts radar chart, strengths/weaknesses, ideal answers, and one-click "Retake Similar Interview".
- **Dashboard, History & Performance Analytics**: MongoDB aggregation-powered stats, searchable/filterable/sortable paginated history, score progression line chart, topic-wise bar chart, category radar, completion donut, and weak-area practice presets.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router v7, Tailwind CSS 3, Framer Motion, Recharts, Lucide Icons, Axios, React Hot Toast |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, `helmet`, `cors`, `express-rate-limit` |
| **Database** | MongoDB (Local `mongod` or MongoDB Atlas) |
| **AI Provider** | Google Gemini REST API (`gemini-2.5-flash` or configured `GEMINI_MODEL`) |
| **Testing** | Jest (`--experimental-vm-modules`), Supertest |

---

## System Architecture

```mermaid
flowchart LR
    U[Browser / React SPA] -->|HTTPS + Bearer JWT| API[Express API Server]
    API --> MW[Helmet + CORS + Sanitizer + Rate Limiter]
    MW --> R[Routes & Validators]
    R --> S[Domain Services]
    S -->|Mongoose + Aggregations| DB[(MongoDB Atlas)]
    S -->|Structured JSON Prompts| AI[Google Gemini API]
```

---

## Folder Structure

```text
interviewmate-ai/
├── client/                         # React + Vite frontend
│   ├── public/
│   │   └── _redirects              # Netlify SPA fallback rule
│   ├── src/
│   │   ├── api/                    # Axios instance & domain API wrappers
│   │   ├── components/
│   │   │   ├── common/             # BrandLogo, ErrorBoundary, PageTransition
│   │   │   ├── report/             # ScoreRing, CriteriaRadarChart, QuestionEvaluationAccordion
│   │   │   └── ui/                 # Button, Input, Select, Card, Modal, Badge, Skeleton, EmptyState
│   │   ├── context/                # AuthContext
│   │   ├── hooks/                  # useAuth
│   │   ├── layouts/                # DashboardLayout (collapsible sidebar + mobile drawer)
│   │   ├── pages/                  # Landing, Auth, Dashboard, NewInterview, Session, Report, History, Analytics, Profile
│   │   ├── routes/                 # ProtectedRoute, PublicRoute
│   │   └── utils/                  # cn, errorParser
│   ├── vercel.json                 # Vercel SPA rewrite rule
│   └── vite.config.js
├── server/                         # Express + Mongoose backend
│   ├── src/
│   │   ├── config/                 # env.js, db.js
│   │   ├── controllers/            # auth, user, interview, dashboard, analytics
│   │   ├── middleware/             # auth, error, rateLimiter, sanitize, validate
│   │   ├── models/                 # User, Interview, Question, Answer, EvaluationReport
│   │   ├── prompts/                # Gemini question & evaluation prompt builders
│   │   ├── routes/                 # API route definitions
│   │   ├── services/               # Business logic, Gemini client, aggregations
│   │   ├── utils/                  # AppError, apiResponse, asyncHandler
│   │   ├── validators/             # express-validator rulesets
│   │   ├── app.js                  # Express app configuration
│   │   └── server.js               # Server bootstrap & MongoDB connection
│   ├── tests/                      # Jest + Supertest integration test suite
│   └── jest.config.js
└── docs/
    ├── API.md                      # Complete REST API reference
    ├── DEPLOYMENT.md               # Production deployment guide
    ├── DEMO_SCRIPT.md              # 5-7 min walkthrough & code guide
    ├── api/                        # .http REST client collections
    └── phases/                     # Phase-by-phase notes & FINAL_OVERVIEW.md
```

---

## Prerequisites

- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **MongoDB** (`mongod` locally on `27017` or a free **MongoDB Atlas** cluster)
- **Google Gemini API Key** from Google AI Studio

---

## Step-by-Step Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/vshawale907/InterviewMate_AI_Assignment.git
cd InterviewMate_AI_Assignment/interviewmate-ai
```

### 2. Configure and start the Backend (`server`)
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` with your MongoDB URI, JWT secret, and Gemini API key, then run:
```bash
npm run dev
```

### 3. Configure and start the Frontend (`client`)
Open a second terminal:
```bash
cd interviewmate-ai/client
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port the Express server listens on |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `MONGO_URI` | **Yes** | — | MongoDB connection string |
| `JWT_SECRET` | **Yes** | — | Long random secret used to sign JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `GEMINI_API_KEY` | **Yes*** | — | Google Gemini API key (*required for AI routes) |
| `GEMINI_MODEL` | **Yes*** | — | Gemini model ID (e.g. `gemini-2.5-flash`) |
| `GEMINI_API_BASE_URL` | No | `https://generativelanguage.googleapis.com/v1beta` | Gemini API base URL |
| `GEMINI_TIMEOUT_MS` | No | `30000` | HTTP timeout for Gemini requests in ms |

### Frontend (`client/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5000/api` | Base URL of the deployed backend API |

---

## Getting Credentials

### Google Gemini API Key
1. Sign in to [Google AI Studio](https://aistudio.google.com/).
2. Click **Get API key** -> **Create API key**.
3. Copy the generated key into `GEMINI_API_KEY` and set `GEMINI_MODEL=gemini-2.5-flash` in `server/.env`.

### MongoDB Atlas Connection URI
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your local IP (or `0.0.0.0/0` for cloud hosts like Render/Railway).
4. Click **Connect** -> **Drivers** -> copy the `mongodb+srv://...` URI, insert your username/password and database name (`interviewmate-ai`), and set it as `MONGO_URI`.

---

## Available Commands

```bash
# Backend development (auto-reload)
npm run dev --prefix server

# Backend production start
npm start --prefix server

# Backend Jest + Supertest integration suite (Gemini mocked)
npm test --prefix server

# Frontend development server
npm run dev --prefix client

# Frontend production bundle
npm run build --prefix client
```

---

## Screenshots (Placeholders)

| Landing & Auth | Live Interview Session |
| --- | --- |
| `docs/screenshots/landing.png` *(Add screenshot after deploy)* | `docs/screenshots/session.png` *(Add screenshot after deploy)* |

| AI Evaluation Report | Dashboard & Analytics |
| --- | --- |
| `docs/screenshots/report.png` *(Add screenshot after deploy)* | `docs/screenshots/analytics.png` *(Add screenshot after deploy)* |

---

## Known Limitations and Future Improvements

- **Single-Region Text Answers Only**: Interviews currently accept typed responses rather than live audio/video transcription or executable sandboxed code runners. Adding Web Speech API / Whisper transcription and a Monaco + Judge0 code execution mode are natural next steps.
- **Synchronous Evaluation Latency**: `POST /api/interviews/:id/evaluate` awaits the single-batch Gemini response (typically 3–10 seconds). While idempotent locking (`evaluationStatus: 'evaluating'`) prevents duplicate calls, offloading long evaluations to a background job queue (e.g., BullMQ + Redis) would improve scale under heavy traffic.
- **In-Memory Rate Limiting**: `express-rate-limit` defaults to process memory, which resets on server restarts and does not synchronize across horizontal replicas; adding a Redis store is recommended for multi-instance production deployments.
- **No Email Verification / Password Reset Flow**: Registration immediately issues a JWT for quick onboarding; production deployments serving public traffic should add SMTP email verification and password reset tokens.
- **Manual Test DB Dependency**: Automated backend tests mock Gemini cleanly, but still expect a reachable MongoDB instance via `TEST_MONGO_URI` / `MONGO_URI` rather than bundling `mongodb-memory-server`.

---

## Additional Documentation

- [REST API Reference](docs/API.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)
- [Demo Video Walkthrough Script](docs/DEMO_SCRIPT.md)
- [End-to-End Project Overview](docs/phases/FINAL_OVERVIEW.md)
