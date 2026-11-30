# Phase 6: AI Evaluation and Final Interview Report

## 1. What Was Built
Phase 6 delivers Gemini-powered answer evaluation, server-side deterministic score aggregation, idempotent report storage, and the full visual interview report UI:

### Backend
- **`EvaluationReport` Model (`server/src/models/EvaluationReport.js`)**:
  - Stores `interview` (`ObjectId`, unique), `user` (`ObjectId`), `overallScore` (`0–100`), `criteriaScores` (`technicalCorrectness`, `relevance`, `conceptualUnderstanding`, `communication` each `0–10`), `summary`, `strengths`, `weaknesses`, `recommendedTopics`, and `questionEvaluations` (`question`, `score`, `feedback`, `idealAnswer`, `strengths`, `improvements`, `criteriaBreakdown`).
- **`Interview` Evaluation Tracking (`server/src/models/Interview.js`)**:
  - Added `evaluationStatus` (`idle | evaluating | completed | failed`) and `evaluationError` so the UI can safely poll evaluation progress and surface retry states.
- **Prompts (`server/src/prompts/interview.prompts.js`)**:
  - Added `EVALUATION_SYSTEM_INSTRUCTION` and `buildEvaluationPrompt` sending all questions, `expectedKeyPoints`, and candidate answers in a single structured-JSON prompt.
- **Evaluation Service (`server/src/services/evaluation.service.js`)**:
  - Clamps all per-question criteria scores to `[0, 10]`, forces `score: 0` and zeroed criteria on skipped/empty answers while requiring an `idealAnswer`, computes `criteriaScores` averages and `overallScore` (`0–100`) server-side from the question scores, and saves `EvaluationReport` atomically.
  - Prevents duplicate Gemini invocations via existing-report lookup and an `evaluationStatus: 'evaluating'` concurrency lock (`202` response when already in flight).
  - Sets `evaluationStatus: 'failed'` and `evaluationError` if Gemini fails after retries.
- **Endpoints (`interview.routes.js`, `interview.controller.js`)**:
  - `POST /api/interviews/:id/evaluate` (protected, owner-only, idempotent; marks interview `evaluated`).
  - `GET /api/interviews/:id/report` (protected, owner-only; returns `evaluationStatus`, `report`, and merged question/answer/evaluation `items`).
- **REST Client Collection**: Updated `docs/api/interviews.http` with `/evaluate` and `/report`.

### Frontend
- **Recharts Dependency**: Installed `recharts` in `client/package.json`.
- **Report Components (`client/src/components/report/`)**:
  - `ScoreRing.jsx`: Animated SVG circular progress ring (`0–100`) with tier badge (`Excellent`, `Strong`, `Developing`, `Needs Practice`).
  - `CriteriaRadarChart.jsx`: Recharts `RadarChart` + numeric breakdown bars for all 4 evaluation criteria (`0–10`).
  - `QuestionEvaluationAccordion.jsx`: Expandable per-question breakdown showing prompt, user answer (or skipped callout), criteria breakdown, AI feedback, strengths/improvements, and ideal answer guide.
- **Report Page (`/interview/:id/report` — `InterviewReportPage.jsx`)**:
  - Automatically triggers `POST /api/interviews/:id/evaluate` after finishing an interview, renders an `"Evaluating your answers..."` loader, polls `/report` if an evaluation is already in progress (`202` / `'evaluating'`), offers **Retry Evaluation** on failure, and never re-calls Gemini on page reload once saved.
  - Includes **"Retake Similar Interview"** (prefills `/interview/new` via router state) and **"Back to Dashboard"** actions.

---

## 2. Folder / File Map
```
interviewmate-ai/
├── docs/
│   ├── api/
│   │   └── interviews.http                       # Added /evaluate and /report
│   └── phases/
│       └── phase-6.md
├── server/src/
│   ├── controllers/
│   │   └── interview.controller.js               # Added evaluateInterview & getInterviewReport
│   ├── models/
│   │   ├── EvaluationReport.js                   # New evaluation report schema
│   │   └── Interview.js                          # Added evaluationStatus & evaluationError
│   ├── prompts/
│   │   └── interview.prompts.js                  # Added evaluation system & user prompts
│   ├── routes/
│   │   └── interview.routes.js                   # Mounted POST /:id/evaluate & GET /:id/report
│   └── services/
│       ├── evaluation.service.js                 # Gemini evaluation, clamping & scoring
│       └── interview.service.js                  # Exported shared interview helpers
└── client/
    ├── package.json                              # Added recharts
    └── src/
        ├── api/
        │   └── interview.api.js                  # Added evaluateInterview & getInterviewReport
        ├── components/report/
        │   ├── CriteriaRadarChart.jsx
        │   ├── QuestionEvaluationAccordion.jsx
        │   └── ScoreRing.jsx
        └── pages/
            ├── InterviewReportPage.jsx           # Full evaluation report & auto-evaluate UI
            └── NewInterviewPage.jsx              # Supports preset state for Retake Similar
```

---

## 3. How the Data Flows
1. Finishing an interview redirects the user to `/interview/:id/report`.
2. `InterviewReportPage` calls `GET /api/interviews/:id/report`.
   - If `report` exists (`evaluationStatus === 'completed'`), it renders immediately without calling Gemini.
   - If `evaluationStatus === 'evaluating'`, it shows the `"Evaluating your answers..."` screen and polls `/report` every 2 seconds.
   - If `interview.status === 'completed'` and not yet evaluated, it automatically calls `POST /api/interviews/:id/evaluate`.
3. `evaluateInterviewSession` claims the evaluation lock (`evaluationStatus: 'evaluating'`), sends all questions, `expectedKeyPoints`, and candidate answers to Gemini in one prompt, validates and clamps scores, forces `0` on skipped/empty answers, computes `overallScore` and `criteriaScores` server-side, persists `EvaluationReport`, and marks `status: 'evaluated'`.
4. Reloading `/interview/:id/report` later reads the saved `EvaluationReport` directly from MongoDB via `GET /report`.

---

## 4. Key Decisions and Why
1. **Server-Side Score Computation & Clamping**: LLMs can hallucinate inconsistent totals or out-of-range numbers. Clamping criteria to `[0, 10]`, forcing skipped questions to `0`, and computing `overallScore` mathematically from `questionEvaluations` guarantees every report is internally consistent.
2. **Idempotent `EvaluationReport` + `evaluationStatus` Lock**: Using a unique index on `EvaluationReport.interview` combined with an atomic `findOneAndUpdate` lock prevents duplicate Gemini calls from double-clicks, React StrictMode mounts, or concurrent tabs.
3. **Single Prompt for Holistic + Per-Question Evaluation**: Sending all questions and answers in one structured call cuts latency and Gemini token/rate-limit overhead compared to N separate per-question API calls, while giving Gemini full context to synthesize overall `strengths`, `weaknesses`, and `recommendedTopics`.
4. **Polling-Friendly `GET /report` State**: Exposing `evaluationStatus` (`idle | evaluating | completed | failed`) lets the frontend cleanly recover from mid-evaluation reloads or transient Gemini failures via polling or explicit retry.

---

## 5. How to Demo It
1. Ensure MongoDB is running and `GEMINI_API_KEY` + `GEMINI_MODEL` are configured in `server/.env`.
2. Complete a mock interview on `/interview/:id` (answer at least 1–2 questions and skip at least 1) and click **Finish**.
3. Observe the automatic redirect to `/interview/:id/report` showing `"Evaluating your answers..."`.
4. Once complete, inspect the animated **Overall Score Ring**, **Recharts Radar Chart**, **Strengths & Areas to Improve** cards, **Recommended Study Topics**, and **Question-by-Question Accordion** (confirming the skipped question scored `0 / 10` while still displaying an **Ideal Answer Guide**).
5. Refresh the browser on `/interview/:id/report` to verify the saved report loads immediately without triggering Gemini again.
6. Click **Retake Similar Interview** to verify `/interview/new` opens pre-configured with the same role, category, difficulty, and question count.

---

## 6. 5 Likely Interview / Viva Questions with Answers

1. **Why do you compute `overallScore` and `criteriaScores` on the server instead of trusting Gemini's overall score?**
   - Language models frequently miscalculate arithmetic averages or drift between per-question scores and an overall summary score. Computing `overallScore` and `criteriaScores` deterministically from the clamped `questionEvaluations` guarantees mathematical consistency across the score ring, radar chart, and question accordion.

2. **How do you prevent duplicate Gemini evaluation requests when React StrictMode runs effects twice or a user refreshes during evaluation?**
   - `evaluateInterviewSession` first checks for an existing `EvaluationReport`, then uses an atomic `Interview.findOneAndUpdate` lock checking `evaluationStatus !== 'evaluating'`. Concurrent requests receive HTTP `202` (`inProgress: true`), prompting the UI to poll `GET /report` rather than starting a second Gemini call.

3. **How are skipped or empty answers handled during evaluation?**
   - Even though the prompt instructs Gemini to grade skipped answers as `0`, `validateAndNormalizeEvaluation` enforces `score: 0` and zeroes all 4 `criteriaBreakdown` fields server-side whenever `skipped` is true or `answerText` is blank—while still requiring Gemini to supply an `idealAnswer` so the candidate learns from the skipped question.

4. **Why send all questions and answers in a single Gemini call instead of one call per question?**
   - A single batched structured-JSON call avoids hitting per-minute Gemini rate limits on 10–20 question interviews, reduces total latency dramatically, and lets the model synthesize cross-question `strengths`, `weaknesses`, and `recommendedTopics` from the entire session.

5. **What happens if Gemini fails halfway through evaluation?**
   - The `catch` block updates `interview.evaluationStatus = 'failed'` and stores `interview.evaluationError`, leaving `EvaluationReport` uncreated. Both the immediate error response and subsequent `GET /report` polls surface the failure so the user can click **Retry Evaluation** cleanly.
