# morrow. — AI Mock Interview & Career Preparation Platform

**Prepare today. Show up tomorrow.**

**morrow.** (built on the InterviewMate AI MERN + Google Gemini stack) is an AI-powered career coaching studio that helps students, freshers, and engineers prepare for real interviews through tailored mock sessions, structured coaching feedback, and long-term performance analytics.

---

## Key Features

- **JWT Authentication & Profile Management**: Secure registration, login, bcrypt password hashing, protected routes, digits-only numeric password validation (`8–128` digits), career target role & experience profile, and password rotation.
- **AI Question Generation**: Generates 3–20 tailored questions via Google Gemini across 5 categories (`Technical`, `DSA`, `DBMS`, `OOPS`, `HR`) and 3 difficulty levels (`Easy`, `Medium`, `Hard`) with internal `expectedKeyPoints` hidden from client APIs, plus automatic fallback across configured Gemini models.
- **Distraction-Free Live Interview Session**: Warm, focused one-question-at-a-time runner with Morrow Coach header, per-question countdown timer, Pause/Resume toggle, optional Web Speech API + Web Audio waveform dictation, auto-save on expiry, `sessionStorage` draft recovery, and browser `beforeunload` warning.
- **AI Evaluation & Coaching Report**: Single-batch Gemini rubric grading (`technicalCorrectness`, `relevance`, `conceptualUnderstanding`, `communication`), server-side score clamping & deterministic `overallScore` calculation, idempotent report caching, animated ScoreRing, Recharts radar chart, strengths/focus areas, ideal answers, and one-click "Retake similar interview".
- **Dashboard, History & Performance Analytics**: MongoDB aggregation-powered KPIs, practice streak tracking, searchable/filterable/sortable paginated history, score progression line chart, topic-wise bar chart, category balance radar, completion donut, and weak-area practice presets.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router v7, Tailwind CSS 3 (`DM Sans` + `DM Serif Display`), Framer Motion, Recharts, Lucide Icons, Axios, React Hot Toast |
| **Backend** | Node.js (ESM), Express 4, Mongoose 8, JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, `helmet`, `cors`, `express-rate-limit` |
| **Database** | MongoDB (Local `mongod` auto-connect/fallback or MongoDB Atlas) |
| **AI Provider** | Google Gemini REST API (`GEMINI_MODEL` + `GEMINI_FALLBACK_MODELS`) |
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
    S -->|Structured JSON Prompts + Model Fallback| AI[Google Gemini API]
```

---

## Folder Structure

```text
InterviewMate_AI_Assignment/
├── .gitignore                              # Root ignore rules (node_modules, .env, dist, .mongodb-data)
├── README.md                               # Root project documentation & setup guide
├── docs/                             # Documentation, API reference & phase notes
│   ├── API.md
│   ├── DEPLOYMENT.md
│   ├── DEMO_SCRIPT.md
│   ├── PROJECT_CONTEXT.md
│   ├── api/
│   │   ├── auth.http
│   │   ├── interviews.http
│   │   └── dashboard-analytics.http
│   └── phases/
├── client/                             # React + Vite frontend
│   ├── public/
│   │   └── _redirects                  # Netlify SPA fallback rule
│   ├── src/
│   │   ├── api/                        # Axios instance & domain API wrappers
│   │   ├── components/
│   │   │   ├── common/                 # BrandLogo, ErrorBoundary, PageTransition
│   │   │   ├── report/                 # ScoreRing, CriteriaRadarChart, QuestionEvaluationAccordion
│   │   │   └── ui/                     # Button, Input, Select, Card, Modal, Badge, Skeleton, EmptyState
│   │   ├── context/                    # AuthContext
│   │   ├── hooks/                      # useAuth
│   │   ├── layouts/                    # DashboardLayout (collapsible sidebar + mobile drawer)
│   │   ├── pages/                      # Landing, Auth, Dashboard, NewInterview, Session, Report, History, Analytics, Profile
│   │   ├── routes/                     # ProtectedRoute, PublicRoute
│   │   └── utils/                      # cn, errorParser
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vercel.json                     # Vercel SPA rewrite rule
│   └── vite.config.js
└── server/                             # Express + Mongoose backend
    ├── src/
    │   ├── config/                     # env.js, db.js (with dev auto-start fallback)
    │   ├── controllers/                # auth, user, interview, dashboard, analytics
    │   ├── middleware/                 # auth, error, rateLimiter, sanitize, validate
    │   ├── models/                     # User, Interview, Question, Answer, EvaluationReport
    │   ├── prompts/                    # Gemini question & evaluation prompt builders
    │   ├── routes/                     # API route definitions
    │   ├── services/                   # Business logic, Gemini client, aggregations
    │   ├── utils/                      # AppError, apiResponse, asyncHandler
    │   ├── validators/                 # express-validator rulesets
    │   ├── app.js                      # Express app configuration
    │   └── server.js                   # Server bootstrap & MongoDB connection
    ├── tests/                          # Jest + Supertest integration test suite
    ├── .env.example
    └── jest.config.js
```

---

## Prerequisites

- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **MongoDB** (`mongod` installed locally on `27017` or a free **MongoDB Atlas** cluster)
- **Google Gemini API Key** from Google AI Studio

---

## Step-by-Step Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/vshawale907/InterviewMate_AI_Assignment.git
cd InterviewMate_AI_Assignment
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
*(In local development with `MONGO_URI=mongodb://127.0.0.1:27017/interviewmate-ai`, `connectDB()` connects to a running MongoDB instance automatically or launches `mongod` in `.mongodb-data` if stopped.)*

### 3. Configure and start the Frontend (`client`)
Open a second terminal from the repo root:
```bash
cd client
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
| `GEMINI_MODEL` | **Yes*** | — | Primary Gemini model ID (e.g. `gemini-3.6-flash` or `gemini-3.8-flash`) |
| `GEMINI_FALLBACK_MODELS` | No | `""` | Comma-separated fallback models if primary hits overload/rate-limit |
| `GEMINI_API_BASE_URL` | No | `https://generativelanguage.googleapis.com/v1beta` | Gemini API base URL |
| `GEMINI_TIMEOUT_MS` | No | `30000` | Per-attempt HTTP timeout for Gemini requests in ms |

### Frontend (`client/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5000/api` | Base URL of the deployed backend API |

---

## Getting Credentials

### Google Gemini API Key
1. Sign in to [Google AI Studio](https://aistudio.google.com/).
2. Click **Get API key** -> **Create API key**.
3. Copy the generated key into `GEMINI_API_KEY` and configure `GEMINI_MODEL` in `server/.env`.

### MongoDB Atlas Connection URI
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your local IP (or `0.0.0.0/0` for cloud hosts like Render/Railway).
4. Click **Connect** -> **Drivers** -> copy the `mongodb+srv://...` URI, insert your username/password and database name (`interviewmate-ai`), and set it as `MONGO_URI`.

---

## Available Commands (from repository root)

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

## Known Limitations and Future Improvements

- **Browser-Dependent Speech Recognition**: Voice dictation in the live session relies on the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), which varies across browsers; typed responses remain the universal fallback.
- **No Live Code Execution Sandbox**: Technical and DSA sessions evaluate written explanations and pseudo-code via Gemini rather than executing code in an isolated runner like Judge0.
- **Synchronous Question Generation & Evaluation**: Both endpoints await Gemini within a bounded 90s server budget; moving heavy batch requests to a background job queue (e.g., BullMQ + Redis) would improve scale under high concurrent traffic.
- **In-Memory Rate Limiting**: `express-rate-limit` defaults to process memory, which resets on server restarts and does not synchronize across horizontal replicas; adding a Redis store is recommended for multi-instance deployments.
- **No Email Verification / Password Reset Flow**: Registration immediately issues a JWT for fast onboarding; public production deployments should add SMTP email verification and password reset links.

---

## Additional Documentation

- [REST API Reference](docs/API.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)
- [Demo Video Walkthrough Script](docs/DEMO_SCRIPT.md)
- [End-to-End Project Overview](docs/phases/FINAL_OVERVIEW.md)
