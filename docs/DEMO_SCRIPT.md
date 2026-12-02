# InterviewMate AI — 6-Minute Demo & Technical Walkthrough Script

Target Duration: **5 to 7 minutes**  
Audience: Technical reviewers, hiring evaluators, or viva panel

---

## Part 1: Live Product Walkthrough (0:00 – 4:00)

### 0:00 – 0:40 | Introduction & Registration
- **Screen**: Landing Page (`/`) -> Register (`/register`)
- **Talk Track**:
  > "Welcome to InterviewMate AI — a full-stack MERN + Google Gemini platform designed to simulate realistic technical and behavioral interviews, score candidate answers against structured rubrics, and visualize readiness over time."
- **Action**:
  1. Click **Get Started** on the Landing Page.
  2. Show client-side validation briefly, then register a brand-new user (e.g., `alex@example.com`, target role `Backend Developer`).
  3. Point out the clean first-time empty state on `/dashboard` (no fabricated mock metrics).

### 0:40 – 1:25 | Configuring an AI Interview
- **Screen**: New Interview (`/interview/new`)
- **Talk Track**:
  > "Let's configure a mock interview. Users pick a role, category—Technical, DSA, DBMS, OOPS, or HR—difficulty level, question count, and pacing."
- **Action**:
  1. Select `Backend Developer`, category `DBMS`, difficulty `Medium`, `3` questions, `60s` per question.
  2. Click **Start Interview**, noting the loading spinner while Gemini generates unique questions with hidden `expectedKeyPoints`.

### 1:25 – 2:30 | Live Interview Session
- **Screen**: Live Session (`/interview/:id`)
- **Talk Track**:
  > "In the live session, candidates see one question at a time with a color-coded countdown timer, character counter, question navigator, and Framer Motion transitions. Drafts persist across refreshes via `sessionStorage` and backend `/session` hydration, and closing the tab triggers a confirmation prompt."
- **Action**:
  1. Answer Question 1 concisely and click **Submit & Next**.
  2. Refresh the browser mid-session on Question 2 to show state restoration from `GET /api/interviews/:id/session`.
  3. Answer Question 2, then click **Skip** on Question 3 to demonstrate skip handling.
  4. Click **Finish**, confirm in the modal, and point out the automatic redirect to `/interview/:id/report`.

### 2:30 – 3:15 | AI Evaluation & Report
- **Screen**: Evaluation Report (`/interview/:id/report`)
- **Talk Track**:
  > "Finishing triggers an idempotent single-prompt Gemini evaluation. Crucially, the server clamps every criteria score between 0 and 10, forces skipped questions to 0, and computes `overallScore` mathematically rather than trusting an LLM's arithmetic guess."
- **Action**:
  1. Show the `"Evaluating your answers..."` loader resolving into the **Score Ring**, **Criteria Radar Chart**, **Strengths & Areas to Improve**, and **Question-by-Question Accordion**.
  2. Expand Question 3 (skipped) to confirm it scored `0 / 10` while still presenting an **Ideal Answer Guide**.
  3. Refresh the page to prove reloading reads the cached `EvaluationReport` from MongoDB without calling Gemini again.

### 3:15 – 4:00 | Dashboard, History & Analytics
- **Screen**: `/dashboard` -> `/history` -> `/analytics`
- **Talk Track**:
  > "Once interviews are evaluated, MongoDB aggregation pipelines power the Dashboard, paginated History filters, and Analytics suite."
- **Action**:
  1. Open `/dashboard` to show stat cards, Score Trend line chart, Category bar chart, and Recent Interviews.
  2. Open `/history`, filter by category/difficulty/role search, and toggle sorting by `Highest Score`.
  3. Open `/analytics` to walk through the Score Improvement line chart, Topic-Wise bar chart, Category Radar, Completion Donut, and **Weak Areas & Practice** button (clicking it to show `/interview/new` pre-filled).

---

## Part 2: Architecture, Security & Code Walkthrough (4:00 – 6:15)

### 4:00 – 5:00 | System Architecture & Key Backend Decisions
- **Files to highlight in IDE**:
  - `server/src/app.js`
  - `server/src/services/gemini.service.js`
  - `server/src/services/evaluation.service.js`
- **Mapped to Evaluation Criteria**:
  1. **Clean Modular Architecture**: Route -> Validator -> Controller -> Service -> Mongoose Model separation, wrapped with `asyncHandler` and centralized `AppError` / `errorHandler`.
  2. **AI Reliability**: `gemini.service.js` reads `env.geminiModel` dynamically, enforces JSON-only output, strips accidental markdown fences, validates schemas, and retries transient 429/5xx/timeout failures.
  3. **Idempotency & Integrity**: Unique indexes on `(interview, question)` for answers and `interview` for `EvaluationReport`, plus an atomic `evaluationStatus: 'evaluating'` lock preventing duplicate Gemini calls.

### 5:00 – 6:00 | Security & Performance Engineering
- **Files to highlight**:
  - `server/src/middleware/auth.middleware.js`
  - `server/src/middleware/sanitize.middleware.js`
  - `server/src/services/analytics.service.js`
- **Points to cover**:
  - Helmet security headers, strict allowlisted `CLIENT_URL` CORS, tiered rate limiting (`20/15m` on `/api/auth`, `300/15m` on `/api`), recursive NoSQL `$`/`.` key sanitization, bcrypt password hashing, JWT `protect` middleware, owner verification (`findOwnedInterview`), and `.select('-expectedKeyPoints')` projection so grading rubrics never leak to the client.
  - Compound MongoDB indexes (`{ user: 1, createdAt: -1 }`, `status`, `category`, `difficulty`) backing aggregation pipelines.

### 6:00 – 6:15 | Automated Testing & Wrap-Up
- **Action / Command**: Run `npm test --prefix server` and `npm run build --prefix client` (or show passing test output).
- **Closing**:
  > "Our Jest + Supertest suite tests auth, CORS, NoSQL sanitization, interview ownership isolation across all routes, and mocked Gemini aggregations, giving confidence that InterviewMate AI is production-ready."
