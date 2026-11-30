# Phase 5: Live Interview Session

## 1. What Was Built
Phase 5 delivers the full end-to-end live mock interview experience across backend session management and the interactive frontend runner:

### Backend
- **`Answer` Model (`server/src/models/Answer.js`)**: Stores `interview` (ref), `question` (ref), `user` (ref), `answerText`, `timeTaken`, `skipped`, `submittedAt`, and `timestamps`, enforced by a unique compound index on `(interview, question)`.
- **Protected Owner-Only Session Endpoints (`interview.routes.js`, `interview.controller.js`, `interview.service.js`)**:
  - `POST /api/interviews/:id/start` — Transitions interview from `created` to `in_progress`, sets `startedAt`, remains idempotent across refreshes/retries, and rejects already-completed interviews (`400`).
  - `PUT /api/interviews/:id/answers` — Validates (`upsertAnswerValidator`) and atomically upserts an answer or skip for a question belonging to the interview; rejects mutations to `completed` or `evaluated` interviews (`400`).
  - `GET /api/interviews/:id/session` — Returns ordered questions (excluding `expectedKeyPoints`), saved answers, computed `progress` (`answeredCount`, `skippedCount`, `remainingCount`, `currentQuestionIndex`), and server-computed `remainingTime` + `remainingSessionTime` so page refreshes resume accurately.
  - `POST /api/interviews/:id/finish` — Bulk-inserts `skipped: true` `Answer` records for any remaining unanswered questions, marks `status: 'completed'` and `completedAt`, and returns a session summary.
- **REST Client Collection**: Updated `docs/api/interviews.http` with `/start`, `/answers`, `/session`, `/finish`, and post-completion rejection requests.

### Frontend
- **Live Session Runner (`/interview/:id` — `InterviewSessionPage.jsx`)**:
  - Displays one question at a time in a spacious dark layout with role/category/difficulty badges, `"Question X of Y"` counter, and visual progress bar.
  - Per-question countdown timer (`timePerQuestion`) with color shifts when low (amber warning `<= 30s` / `<= 25%`, pulsing rose critical `<= 15s`); on expiry, auto-saves the current draft (or marks skipped if blank) and advances automatically.
  - Answer `<textarea>` with live `10,000`-character counter, **Submit & Next**, **Skip**, **Previous**, a color-coded **Question Navigator** (`Current`, `Answered`, `Skipped`, `Remaining`), and a **Confirm Finish Modal** summarizing answered, skipped, and unanswered counts.
  - Restores progress and timer state from `GET /api/interviews/:id/session` on page refresh, persists unsaved drafts in `sessionStorage`, warns on accidental tab close via `beforeunload`, animates question transitions with Framer Motion, and preserves typed text with an inline **Retry** banner if an API save fails.
- **Report Route Placeholder (`/interview/:id/report` — `InterviewReportPage.jsx`)**:
  - Displays real completion counts (`totalQuestions`, `answeredCount`, `skippedCount`) from `/session` alongside a Phase 6 AI evaluation report placeholder.

---

## 2. Folder / File Map
```
interviewmate-ai/
├── docs/
│   ├── api/
│   │   └── interviews.http             # Added Phase 5 session endpoints
│   └── phases/
│       └── phase-5.md
├── server/src/
│   ├── controllers/
│   │   └── interview.controller.js     # Added start, submitAnswer, getSession, finish
│   ├── models/
│   │   └── Answer.js                   # Answer schema + unique (interview, question) index
│   ├── routes/
│   │   └── interview.routes.js         # Mounted /start, /answers, /session, /finish
│   ├── services/
│   │   └── interview.service.js        # Ownership helper, session timing, upsert, finish
│   └── validators/
│       └── interview.validator.js      # Added upsertAnswerValidator
└── client/src/
    ├── api/
    │   └── interview.api.js            # Added startInterview, getSession, saveAnswer, finishInterview
    ├── layouts/
    │   └── DashboardLayout.jsx         # Topbar titles for session & report routes
    ├── pages/
    │   ├── InterviewReportPage.jsx     # Report route placeholder backed by /session
    │   └── InterviewSessionPage.jsx    # Live interview runner UI
    └── App.jsx                         # Wired /interview/:id and /interview/:id/report
```

---

## 3. How the Data Flows
1. Entering `/interview/:id` triggers `GET /api/interviews/:id/session`.
2. If the interview is already `completed` or `evaluated`, the user is redirected to `/interview/:id/report`. If `created`, the client calls `POST /api/interviews/:id/start` (idempotent) and re-loads `/session`.
3. `InterviewSessionPage` restores saved answers, merges any `sessionStorage` drafts, jumps to `progress.currentQuestionIndex`, and seeds the countdown timer from `remainingTime`.
4. Clicking **Submit & Next**, clicking **Skip**, or letting the timer reach `00:00` calls `PUT /api/interviews/:id/answers`. If the network call fails, the typed draft remains intact in state and `sessionStorage`, and a **Retry** banner lets the user re-send without retyping.
5. Confirming **Finish** in the modal calls `POST /api/interviews/:id/finish`, which auto-skips unanswered questions, sets `status = 'completed'`, clears temporary drafts, disables the `beforeunload` guard, and redirects to `/interview/:id/report`.

---

## 4. Key Decisions and Why
1. **Unique `(interview, question)` Index + Atomic `findOneAndUpdate` Upsert**: Allows candidates to jump back via the Question Navigator and revise an answer without creating duplicate `Answer` rows or race conditions.
2. **Server-Computed `remainingTime` for Refresh Resilience**: Tracking `startedAt` and accumulated `timeTaken` on the server lets `GET /session` calculate how long the candidate has already spent on the current question, preventing users from resetting the countdown timer simply by refreshing the page.
3. **Dual Draft Persistence (React State + `sessionStorage`)**: Keeping typed answers in `sessionStorage` per interview ID alongside React state ensures zero text loss on temporary API failures or accidental refreshes, and gets cleared cleanly on Finish.
4. **Shared `findOwnedInterview` & `CLOSED_STATUSES` Guards**: Centralizing ownership checks and completion locking prevents cross-user tampering and guarantees no answers can be altered once an interview is finished.
5. **Single-Trigger Expiry Ref (`expiryTriggeredRef`)**: Guards the `secondsLeft === 0` effect so React re-renders during auto-save cannot fire duplicate `PUT /answers` requests when the timer hits zero.

---

## 5. How to Demo It
1. Start MongoDB, the Express server (`npm run dev`), and the Vite client (`npm run dev`).
2. Create an interview from `/interview/new` -> you will land directly on `/interview/:id` with Question 1 and the countdown timer active.
3. Answer Question 1 and click **Submit & Next** -> observe smooth Framer Motion transition, progress bar update, and Question 1 turning green in the navigator.
4. Refresh the browser mid-interview -> verify the session restores at Question 2 with Q1 saved and timer continuing.
5. Click **Skip** on Question 2 -> observe amber skipped badge in the navigator.
6. Wait for the countdown timer to reach low-time warning colors and expire -> verify automatic save and advance.
7. Click **Finish**, inspect the counts in the confirmation modal, confirm -> verify redirect to `/interview/:id/report` and that subsequent `PUT /answers` requests are rejected with `400`.

---

## 6. 5 Likely Interview / Viva Questions with Answers

1. **How does the app prevent duplicate `Answer` documents if a user edits a previously answered question or double-clicks Submit?**
   - The `Answer` schema enforces a unique compound index on `{ interview: 1, question: 1 }`, and `upsertInterviewAnswer` uses `Answer.findOneAndUpdate` with `{ upsert: true }` instead of `Answer.create`, updating the existing record cleanly.

2. **What happens if a user opens DevTools or sends a `PUT /answers` request after finishing an interview?**
   - `upsertInterviewAnswer` checks `CLOSED_STATUSES.has(interview.status)` (`'completed'` or `'evaluated'`) and rejects the request with HTTP `400` (`"Cannot submit answers to a completed interview"`).

3. **How do you ensure unfinished questions aren't left missing when a candidate ends an interview early?**
   - `finishInterviewSession` queries all `Question` IDs for the interview, subtracts questions that already have an `Answer` record, bulk-inserts `skipped: true` documents for the remaining ones, and atomically marks `status = 'completed'`.

4. **How does the frontend prevent losing the user's typed answer if Wi-Fi drops when they click Submit?**
   - `persistQuestionResponse` only advances or clears state inside the `try` block after a `200` response. Meanwhile, `handleDraftChange` mirrors every keystroke into `sessionStorage`, and the `catch` block stores the failed payload in `failedAction` to display an inline **Retry** button.

5. **Why is `POST /api/interviews/:id/start` designed to be idempotent?**
   - Because `/interview/:id` calls `/session` and `/start` when loading or recovering from a network glitch or strict-mode double mount, making `/start` return `200` without overwriting `startedAt` if `status` is already `'in_progress'` avoids false errors and preserves the original session start timestamp.
