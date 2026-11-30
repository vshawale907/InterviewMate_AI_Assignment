# Phase 7: Dashboard, Interview History and Performance Analytics

## 1. What Was Built
Phase 7 completes the candidate readiness workspace with MongoDB aggregation pipelines, indexed history filtering/pagination, and dark-mode Recharts dashboards across three primary views:

### Backend
- **Dashboard Service, Controller & Route (`dashboard.service.js`, `dashboard.controller.js`, `dashboard.routes.js`)**:
  - `GET /api/dashboard/stats` (protected, owner-scoped): uses MongoDB aggregation across `Interview` and `EvaluationReport` to compute `totalInterviews`, `completedInterviews`, `evaluatedInterviews`, `averageScore`, `bestScore`, the 5 most recent interviews (joined with `overallScore`), `categoryPerformance`, and chronological `scoreTrend` (latest 10 evaluated interviews).
- **History Endpoint (`interview.routes.js`, `interview.controller.js`, `interview.service.js`)**:
  - `GET /api/interviews` (protected, owner-scoped): paginated aggregation supporting `page`, `limit` (capped at 50), filters (`category`, `difficulty`, regex-escaped case-insensitive `role`), and sorting (`sortBy` = `date` | `score`, `sortOrder` = `asc` | `desc`, keeping unscored interviews after scored ones when sorting by score).
- **Analytics Service, Controller & Route (`analytics.service.js`, `analytics.controller.js`, `analytics.routes.js`)**:
  - `GET /api/analytics/overview` (protected, owner-scoped): aggregates `scoreOverTime`, `categoryPerformance` (with criteria breakdowns), `topicPerformance` (unwinding `questionEvaluations` and joining `questions` + `interviews`), `completionStats` (`created`, `in_progress`, `completed`, `evaluated`, `total`, `started`, `completedTotal`, `evaluatedTotal`), `weakAreas` (lowest-scoring topics with question counts and category), and `criteriaAverages`.
- **Database Indexes (`Interview.js`, `EvaluationReport.js`)**:
  - Added compound indexes on `Interview` (`{ user: 1, status: 1 }`, `{ user: 1, category: 1 }`, `{ user: 1, difficulty: 1 }`, alongside `{ user: 1, createdAt: -1 }`) and on `EvaluationReport` (`{ user: 1, createdAt: -1 }`).
- **App Mounting (`server/src/app.js`)**:
  - Mounted `/api/dashboard` and `/api/analytics` routes.

### Frontend
- **API Clients (`client/src/api/`)**:
  - Added `dashboard.api.js`, `history.api.js`, and `analytics.api.js`.
- **Dashboard Page (`/dashboard` — `DashboardPage.jsx`)**:
  - Stat cards (`Completed Interviews`, `Average Score`, `Best Score`, `AI Evaluated`), **Score Trend** line chart, **Skill / Category Scores** bar chart, **Recent Interviews** list with status/score badges and direct links to reports or active sessions, **"Start New Interview"** CTA, first-time empty state, skeleton loaders, and error retry states.
- **History Page (`/history` — `HistoryPage.jsx`)**:
  - Debounced job-role search, category and difficulty dropdowns, date/score sort selector, responsive desktop table + mobile card list, score badges, pagination controls, differentiated empty states (no history vs. no filter matches with **Clear Filters**), and error retry states.
- **Analytics Page (`/analytics` — `AnalyticsPage.jsx`)**:
  - Responsive dark-mode Recharts suite: **Score Improvement Over Time** line chart, **Topic-Wise Performance** horizontal bar chart, **Category Radar** chart, **Session Completion** donut chart, and **Weak Areas & Practice** panel whose practice buttons navigate to `/interview/new` with pre-filled configuration via router state.
- **Routing (`client/src/App.jsx`)**:
  - Replaced placeholder routes for `/history` and `/analytics` with `HistoryPage` and `AnalyticsPage`.

---

## 2. Folder / File Map
```
interviewmate-ai/
├── docs/phases/
│   └── phase-7.md
├── server/src/
│   ├── app.js                                    # Mounted /api/dashboard and /api/analytics
│   ├── controllers/
│   │   ├── analytics.controller.js               # GET /api/analytics/overview handler
│   │   ├── dashboard.controller.js               # GET /api/dashboard/stats handler
│   │   └── interview.controller.js               # Added listInterviews history handler
│   ├── models/
│   │   ├── EvaluationReport.js                   # Added { user: 1, createdAt: -1 } index
│   │   └── Interview.js                          # Added compound status/category/difficulty indexes
│   ├── routes/
│   │   ├── analytics.routes.js
│   │   ├── dashboard.routes.js
│   │   └── interview.routes.js                   # Added GET /api/interviews
│   └── services/
│       ├── analytics.service.js                  # Aggregation pipelines for analytics overview
│       ├── dashboard.service.js                  # Aggregation pipelines for dashboard stats
│       └── interview.service.js                  # Added getInterviewHistory aggregation
└── client/src/
    ├── App.jsx                                   # Wired HistoryPage & AnalyticsPage
    ├── api/
    │   ├── analytics.api.js
    │   ├── dashboard.api.js
    │   └── history.api.js
    └── pages/
        ├── AnalyticsPage.jsx                     # Line, Bar, Radar, Donut charts & Weak Areas
        ├── DashboardPage.jsx                     # Live stats, charts, recent list, empty state
        └── HistoryPage.jsx                       # Filters, sorting, pagination & report links
```

---

## 3. How the Data Flows
1. All Phase 7 endpoints authenticate via `protect`, scoping every `$match` stage to `new mongoose.Types.ObjectId(req.user._id)`.
2. `DashboardPage` calls `GET /api/dashboard/stats`, receiving aggregated counts, score stats, recent 5 interviews joined with `EvaluationReport`, category averages, and the latest 10 score trend points.
3. `HistoryPage` debounces the role input and queries `GET /api/interviews?page=...&limit=10&category=...&difficulty=...&role=...&sortBy=...&sortOrder=...`.
4. `AnalyticsPage` calls `GET /api/analytics/overview`, which unwinds `questionEvaluations`, looks up `Question` topics and `Interview` categories, and returns series for all 4 Recharts visualizations plus sorted `weakAreas`.
5. Clicking **Practice** on any weak area navigates to `/interview/new` passing `{ state: { preset: { category, difficulty, totalQuestions, timePerQuestion } } }`, which `NewInterviewPage` reads to pre-populate the interview configuration.

---

## 4. Key Decisions and Why
1. **MongoDB Aggregation Pipelines + Compound Indexes**: Computing sums, averages, max scores, topic breakdowns, and joined history rows inside MongoDB prevents loading full report documents into Node memory and leverages `{ user: 1, ... }` indexes for per-user query isolation and speed.
2. **Safe Score Sorting in History**: Adding `_hasScore` as the primary sort key when `sortBy=score` ensures unscored (`in_progress` / `created`) sessions always trail evaluated interviews rather than jumping to the top when sorting ascending.
3. **Regex Input Escaping & Explicit `ObjectId` Casting**: Escaping special regex characters in `role` filtering avoids invalid-regex crashes on inputs like `C++`, and explicit `ObjectId` casting guarantees `$match` filters work reliably inside MongoDB aggregation pipelines.
4. **Per-Widget Skeleton, Empty, and Error States**: Wrapping every chart and list independently with loading skeletons, contextual empty states, and retry actions keeps the dashboard usable for both brand-new users and returning users experiencing transient network errors.

---

## 5. How to Demo It
1. Register a brand-new user account and visit `/dashboard`, `/history`, and `/analytics` to observe the first-time empty states and empty-chart placeholders.
2. Complete and evaluate 3 or more interviews across different categories (e.g., `DBMS`, `DSA`, `Technical`) and difficulties (`Easy`, `Medium`, `Hard`).
3. Return to `/dashboard` to verify live stat cards, the **Score Trend** line chart, **Skill / Category Scores** bar chart, and **Recent Interviews** list with links to reports.
4. Visit `/history`, filter by category, difficulty, or job role search, toggle sort order (`Highest Score` / `Lowest Score` / `Newest First`), paginate, and open any report.
5. Visit `/analytics` to inspect the **Score Improvement**, **Topic-Wise Performance**, **Category Radar**, **Session Completion Donut**, and **Weak Areas & Practice** panel; click a **Practice** button to confirm `/interview/new` opens pre-filled with that category.

---

## 6. 5 Likely Interview / Viva Questions with Answers

1. **Why use MongoDB aggregation pipelines instead of fetching all interviews and reports in JavaScript?**
   - Aggregation pushes filtering (`$match`), joining (`$lookup`), unwinding (`$unwind`), and grouping (`$group`) to the database engine using indexed fields, transferring only compact summary documents over the wire rather than large arrays of question evaluations and answer texts.

2. **Why is explicit `new mongoose.Types.ObjectId(userId)` required inside `$match` in aggregation?**
   - Unlike Mongoose `Model.find()`, raw aggregation pipelines do not automatically cast string IDs against schema types. Explicitly constructing an `ObjectId` guarantees `$match: { user: uid }` matches the stored `ObjectId` references.

3. **How do you compute topic-wise performance when topics live on `Question` rather than `EvaluationReport`?**
   - `getAnalyticsOverview` unwinds `EvaluationReport.questionEvaluations`, performs a `$lookup` against the `questions` collection on `questionEvaluations.question -> _id` (plus `interviews` for category), and groups by `questionDoc.topic` to compute average score and question count per topic.

4. **How do you prevent regex injection or crashes when searching job roles in `/api/interviews`?**
   - User search input is trimmed and passed through `escapeRegex` (`/[.*+?^${}()|[\]\\]/g`) before constructing `{ $regex, $options: 'i' }`, ensuring roles like `C++ Engineer` or `Node.js (Backend)` execute safely without syntax errors.

5. **How does the Weak Areas panel integrate with starting a new interview?**
   - Each weak-area item includes the associated `category` and `avgScore`. Clicking **Practice** calls `navigate('/interview/new', { state: { preset: ... } })`, and `NewInterviewPage` reads `location.state?.preset` to pre-select the category and appropriate difficulty level.
