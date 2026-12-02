# InterviewMate AI — Final Project Overview (Phases 1–8)

This document ties together the entire engineering progression of **InterviewMate AI** from initial scaffolding through production hardening, making it easy to explain the system end-to-end.

---

## End-to-End Lifecycle Summary

```mermaid
flowchart TD
    P1[Phase 1: Monorepo & Configs] --> P2[Phase 2: Auth & User Security APIs]
    P2 --> P3[Phase 3: Dark SaaS UI & Auth Context]
    P3 --> P4[Phase 4: Gemini Question Generator]
    P4 --> P5[Phase 5: Timed Live Interview Runner]
    P5 --> P6[Phase 6: Single-Batch AI Evaluation & Report]
    P6 --> P7[Phase 7: Aggregation Dashboard, History & Analytics]
    P7 --> P8[Phase 8: Security Audit, Jest Suite & Deploy Prep]
```

---

## Phase-by-Phase Synthesis

1. **Phase 1 — Foundation & Monorepo Setup**
   - Established the separated `client/` (React + Vite + Tailwind) and `server/` (Node ESM + Express + Mongoose) architecture, `.gitignore`, `.env.example` templates, and `PROJECT_CONTEXT.md`.

2. **Phase 2 — Authentication, Users & Security Baseline**
   - Implemented `User` schema with `bcrypt` hashing (`select: false` on password), JWT `protect` middleware, `register`/`login`/`me`/`profile`/`change-password` endpoints, `express-validator` schemas, `helmet`, strict `CORS`, rate limiting, and standardized `{ success, message, data }` envelopes via `AppError` + `errorHandler`.

3. **Phase 3 — Frontend Design System & Workspace Shell**
   - Built a reusable dark-theme component library (`Button`, `Input`, `Select`, `Card`, `Modal`, `Badge`, `Spinner`, `Skeleton`, `EmptyState`), Axios token/401 interceptors, `AuthContext`, `ProtectedRoute`/`PublicRoute`, `ErrorBoundary`, and responsive `DashboardLayout` with collapsible sidebar and mobile drawer.

4. **Phase 4 — AI Question Generation**
   - Modeled `Interview` and `Question` (with `expectedKeyPoints`), built a resilient `gemini.service.js` wrapper (dynamic `env.geminiModel`, JSON extraction, code-fence stripping, timeout, retries), prompt templates in `interview.prompts.js`, and the interactive `NewInterviewPage` configurator (`/interview/new`).

5. **Phase 5 — Live Interview Session**
   - Added `Answer` model with unique `{ interview, question }` index and idempotent session lifecycle endpoints (`/start`, `/answers`, `/session`, `/finish`).
   - Built `InterviewSessionPage` (`/interview/:id`) with per-question countdown timers, auto-save on expiry, `sessionStorage` draft recovery, reload hydration from `/session`, `beforeunload` warning, question navigator, and Framer Motion transitions.

6. **Phase 6 — AI Evaluation & Final Interview Report**
   - Added `EvaluationReport` (unique on `interview`) and `evaluationStatus` tracking (`idle | evaluating | completed | failed`).
   - Built `evaluation.service.js` to send all Q&A pairs + `expectedKeyPoints` in a single Gemini call, clamp criteria to `[0, 10]`, force `0` on skipped/blank answers, compute `overallScore` (`0–100`) deterministically server-side, and cache results idempotently.
   - Built `InterviewReportPage` (`/interview/:id/report`) with auto-evaluation, polling, `ScoreRing`, `CriteriaRadarChart`, strengths/weaknesses, and `QuestionEvaluationAccordion`.

7. **Phase 7 — Dashboard, History & Performance Analytics**
   - Added compound MongoDB indexes and aggregation services for `/api/dashboard/stats`, `/api/interviews` (filtered, sorted, paginated history), and `/api/analytics/overview` (trends, topics, categories, completion breakdown, and weak areas).
   - Built live `DashboardPage`, `HistoryPage`, and `AnalyticsPage` with responsive dark-mode Recharts, skeletons, empty states, error retries, and one-click weak-area practice presets.

8. **Phase 8 — Audit, Testing, Documentation & Deployment**
   - Added recursive NoSQL `$`/`.` sanitization (`mongoSanitizeMiddleware`), query validators (`listInterviewsValidator`), proxy-aware rate limiting, production health diagnostics, SPA fallback configs (`_redirects`, `vercel.json`), Vite chunk splitting, unused code removal, Jest + Supertest integration suite (`npm test`), and complete docs (`README.md`, `API.md`, `DEPLOYMENT.md`, `DEMO_SCRIPT.md`, `FINAL_OVERVIEW.md`).

---

## Core Architectural Invariants

- **Strict Ownership**: Every single-interview and aggregation query scopes by `req.user._id`; non-owners receive `403`.
- **Zero Rubric Leakage**: `Question.expectedKeyPoints` is stored solely for server-side Gemini prompts and excluded from all API projections.
- **Deterministic Grading**: AI supplies structured rubric inputs; the server enforces bounds, skipped-question penalties, and aggregate arithmetic.
- **Resilience at Every Boundary**: Retries + timeouts on Gemini, unique database indexes against race conditions, React `ErrorBoundary` + per-chart retry UIs, and `sessionStorage` + `/session` recovery during live tests.
