# Phase 4: Interview Configuration and AI Question Generation

## 1. What Was Built
Phase 4 implements configurable mock interview creation, Google Gemini AI question generation with retry/validation resilience, MongoDB persistence, owner-scoped retrieval, and the frontend interview configurator:

### Backend
- **Models**:
  - `Interview.js`: Stores `user` (ref), `jobRole`, `category` (`Technical`, `HR`, `DSA`, `DBMS`, `OOPS`), `difficulty` (`Easy`, `Medium`, `Hard`), `totalQuestions` (`3–20`), `timePerQuestion` (`30–600s`, default `120s`), `status` (`created | in_progress | completed | evaluated`), `startedAt`, `completedAt`, and `timestamps`.
  - `Question.js`: Stores `interview` (ref), `user` (ref), `order`, `text`, `topic`, and `expectedKeyPoints` (`[String]`) with a unique compound index `{ interview: 1, order: 1 }`.
- **Reusable Gemini Service (`gemini.service.js`)**:
  - Reads `GEMINI_MODEL` and `GEMINI_API_KEY` from `env.js` (never hardcodes a model name).
  - Enforces JSON-only output (`responseMimeType: 'application/json'` + prompt instruction).
  - Strips markdown code fences (` ```json ... ``` `), parses JSON safely, runs optional schema validation, and retries up to `2` times on malformed JSON, empty responses, timeouts (`AbortController`), `429` rate limits, and `5xx` transient errors.
  - Maps HTTP/network errors cleanly (`503` missing config, `429` rate limit, `502` invalid key / invalid AI output, `504` timeout).
- **Prompts & Question Generator (`interview.prompts.js`, `questionGenerator.service.js`)**:
  - Prompt templates isolated in `server/src/prompts/interview.prompts.js`.
  - Validates that Gemini returns `N` unique, non-empty questions with `topic` and `expectedKeyPoints`.
- **Endpoints, Validation & Ownership (`interview.routes.js`, `interview.controller.js`, `interview.service.js`, `interview.validator.js`)**:
  - `POST /api/interviews` (protected): Validates config (`role`, `category`, `difficulty`, `totalQuestions` `3–20`), generates questions via Gemini before saving `Interview` + `Question` docs, and returns `{ interview, questions }` **without** `expectedKeyPoints`.
  - `GET /api/interviews/:id` (protected): Enforces owner-only access (`403` for non-owners, `404` if missing, `400` on invalid ID) and excludes `expectedKeyPoints`.
- **REST Client Collection**: `docs/api/interviews.http`.

### Frontend
- **Interview API Client (`client/src/api/interview.api.js`)**: `createInterview` (with 65s timeout for AI generation + retries) and `getInterviewById`.
- **Interview Configuration Page (`/interview/new` — `NewInterviewPage.jsx`)**:
  - Preset job role pills + custom role input (pre-populated from `user.targetRole`).
  - Category cards (`Technical`, `DSA`, `DBMS`, `OOPS`, `HR`).
  - Difficulty toggle (`Easy`, `Medium`, `Hard`).
  - Question count range slider (`3–20`) with quick presets + time-per-question selector (`60s–300s`).
  - Live sticky summary panel, generating-questions loading state, and error banner with **Retry**.
- **Interview Preview Page (`/interview/:id` — `InterviewPreviewPage.jsx`)**:
  - Loads the created interview via `GET /api/interviews/:id` and renders the generated question set (`order`, `topic`, `text`) with loading skeletons and error handling.

---

## 2. Folder / File Map
```
interviewmate-ai/
├── docs/
│   ├── api/
│   │   └── interviews.http
│   └── phases/
│       └── phase-4.md
├── server/src/
│   ├── config/
│   │   └── env.js                      # Added GEMINI_API_BASE_URL & GEMINI_TIMEOUT_MS
│   ├── controllers/
│   │   └── interview.controller.js
│   ├── models/
│   │   ├── Interview.js
│   │   └── Question.js
│   ├── prompts/
│   │   └── interview.prompts.js
│   ├── routes/
│   │   └── interview.routes.js
│   ├── services/
│   │   ├── gemini.service.js
│   │   ├── interview.service.js
│   │   └── questionGenerator.service.js
│   ├── validators/
│   │   └── interview.validator.js
│   └── app.js                          # Mounted /api/interviews
└── client/src/
    ├── api/
    │   └── interview.api.js
    ├── layouts/
    │   └── DashboardLayout.jsx         # Dynamic /interview/:id page title
    ├── pages/
    │   ├── DashboardPage.jsx
    │   ├── InterviewPreviewPage.jsx
    │   └── NewInterviewPage.jsx
    └── App.jsx                         # Wired /interview/new and /interview/:id
```

---

## 3. How the Data Flows
1. User configures `jobRole`, `category`, `difficulty`, `totalQuestions`, and `timePerQuestion` on `/interview/new` and clicks **Start Interview**.
2. `interviewApi.createInterview` sends `POST /api/interviews` with the user's JWT token.
3. `protect` attaches `req.user`; `createInterviewValidator` + `validate` enforce bounds (`3–20` questions, allowed categories/difficulties).
4. `createInterviewSession` calls `generateInterviewQuestions`, which builds a prompt from `interview.prompts.js` and invokes `generateJsonFromGemini` (reading `GEMINI_MODEL` and `GEMINI_API_KEY` from `.env`).
5. Gemini returns JSON; `gemini.service.js` strips code fences, parses JSON, and `questionGenerator.service.js` verifies `N` unique questions with `expectedKeyPoints` (retrying up to 2 times if invalid/transiently failed).
6. Once valid questions are ready, `Interview` and `Question` documents are saved in MongoDB (`expectedKeyPoints` stored privately in DB).
7. API responds `201` with `{ interview, questions }` (omitting `expectedKeyPoints`), and the frontend navigates to `/interview/:id`, which fetches `GET /api/interviews/:id` (owner-checked) to display the generated question set.

---

## 4. Key Decisions and Why
1. **Generate Questions Before Creating `Interview` Document**: Calling `questionGenerator.service.js` before `Interview.create()` (plus a rollback delete if `Question.insertMany` fails) prevents orphan `Interview` records with zero questions whenever Gemini fails or times out.
2. **Keep `expectedKeyPoints` Server-Side Only**: Storing `expectedKeyPoints` in MongoDB while stripping it in `formatPublicQuestion` and `.select('-expectedKeyPoints')` prevents candidates from seeing answer rubrics in browser network responses during mock interviews.
3. **Separate `prompts/` Module**: Keeping prompt templates in `server/src/prompts/interview.prompts.js` decouples prompt engineering from API transport (`gemini.service.js`) and orchestration (`questionGenerator.service.js`).
4. **Targeted Retries vs. Immediate Fail**: `gemini.service.js` retries up to 2 times on transient failures (`429`, `5xx`, timeouts, empty output, malformed JSON) with short backoff, while failing immediately on non-retryable configuration/auth errors (`401`/`403` invalid key, missing env vars).
5. **Explicit 65s Axios Timeout on Interview Creation**: Standard `15s` API timeouts can abort legitimate AI generation + retry loops; overriding the timeout on `createInterview` avoids false client-side failures.

---

## 5. How to Demo It
1. Set `GEMINI_API_KEY` and `GEMINI_MODEL` (e.g., `gemini-2.5-flash`) in `interviewmate-ai/server/.env`, and ensure MongoDB is running.
2. Start backend (`npm run dev` in `server/`) and frontend (`npm run dev` in `client/`).
3. Sign in at `http://localhost:5173/login` and navigate to **New Interview** (`/interview/new`).
4. Choose a role (e.g., `Full Stack Engineer`), select `Technical` or `DSA`, toggle `Medium`, drag the slider to `5` questions, and click **Start Interview**.
5. Observe the generating loading state, automatic redirect to `/interview/:id`, and the rendered 5 generated questions (topics + prompts, no key points exposed).
6. Optionally open `docs/api/interviews.http` to verify `403 Forbidden` when another user requests `GET /api/interviews/:id`.

---

## 6. 5 Likely Interview / Viva Questions with Answers

1. **Why do you store `expectedKeyPoints` in MongoDB if you exclude them from `POST /api/interviews` and `GET /api/interviews/:id`?**
   - `expectedKeyPoints` act as the grading rubric for the AI evaluator in later phases when the candidate submits answers. Keeping them hidden during question delivery prevents candidates from inspecting DevTools to see the expected answer checklist beforehand.

2. **How does `gemini.service.js` handle LLMs occasionally wrapping JSON in markdown backticks or returning malformed output?**
   - It sends `responseMimeType: 'application/json'` and an explicit JSON-only instruction, runs `stripCodeFences()` to remove ```` ```json ```` wrappers before `JSON.parse()`, validates the parsed structure via a callback, and retries up to 2 times if parsing or schema validation fails.

3. **Why shouldn't retries be attempted on a `401` or invalid `API key` response from Gemini?**
   - Authentication and configuration errors are deterministic—retrying immediately with the same invalid key wastes latency and quota without ever succeeding. Only transient errors (`429`, `5xx`, timeouts, empty/malformed responses) are retried.

4. **How do you guarantee a user cannot view another user's generated interview via `GET /api/interviews/:id`?**
   - First `protect` verifies the JWT and attaches `req.user`. Then `getInterviewById` compares `interview.user.toString()` against `req.user._id.toString()` and throws a `403` `AppError` if they do not match.

5. **Why generate questions before inserting the `Interview` document instead of creating the `Interview` first?**
   - If Gemini rate-limits, times out, or fails validation, creating the `Interview` upfront would leave dangling `Interview` records with zero `Question` documents in MongoDB. Generating first (and rolling back on `insertMany` errors) keeps database state consistent.
