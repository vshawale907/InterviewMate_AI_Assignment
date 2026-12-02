# Morrow — REST API Reference

Base URL:
- Local Development: `http://localhost:5000/api`
- Production: `https://<your-backend-host>/api`

---

## Global Conventions

### Response Envelope
Every endpoint returns a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {}
}
```
Validation and error responses follow:
```json
{
  "success": false,
  "message": "Validation failed",
  "data": {
    "errors": [
      { "field": "password", "message": "Password must contain only digits (8 to 128 digits)" }
    ]
  }
}
```

### Authentication
Protected routes require a Bearer JWT issued by `/api/auth/register` or `/api/auth/login`:
```http
Authorization: Bearer <jwt_token>
```

### Security, Sanitization & Rate Limits
- **CORS**: Restricted to explicit origin(s) in `CLIENT_URL` (unauthorized origins receive `403 Not allowed by CORS`).
- **NoSQL Injection Protection**: `mongoSanitizeMiddleware` strips `$`-prefixed, `.`-containing, and prototype-pollution keys from `req.body`, `req.query`, and `req.params`.
- **Rate Limits**:
  - General API (`/api/*`): `300` requests per `15` minutes per IP.
  - Authentication (`/api/auth/*`): `20` requests per `15` minutes per IP.
- **Password Policy**: All passwords (`register`, `login`, `change-password`) accept **digits only** (`0-9`), `8` to `128` digits (`/^\d{8,128}$/`).
- **Resource Isolation**: Single-interview, session, report, dashboard, and analytics routes enforce ownership via `req.user._id` (`403` on cross-user access). `Question.expectedKeyPoints` is never exposed in any API response.

---

## Endpoint Summary

| Module | Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- | --- |
| Health | `GET` | `/api/health` | Public | Server, DB & uptime check |
| Auth | `POST` | `/api/auth/register` | Public | Create user account & issue JWT |
| Auth | `POST` | `/api/auth/login` | Public | Authenticate & issue JWT |
| Auth | `GET` | `/api/auth/me` | Protected | Fetch current user profile |
| Users | `PUT` | `/api/users/profile` | Protected | Update profile metadata |
| Users | `PUT` | `/api/users/change-password` | Protected | Rotate numeric password |
| Interviews | `GET` | `/api/interviews` | Protected | Paginated, filtered & sorted history |
| Interviews | `POST` | `/api/interviews` | Protected | Create interview & generate Gemini questions |
| Interviews | `GET` | `/api/interviews/:id` | Owner | Fetch interview & public questions |
| Session | `POST` | `/api/interviews/:id/start` | Owner | Start session (`in_progress`, idempotent) |
| Session | `GET` | `/api/interviews/:id/session` | Owner | Restore questions, answers, progress & timer |
| Session | `PUT` | `/api/interviews/:id/answers` | Owner | Upsert answer or skip status for a question |
| Session | `POST` | `/api/interviews/:id/finish` | Owner | Complete interview & skip unanswered prompts |
| Evaluation | `POST` | `/api/interviews/:id/evaluate` | Owner | Run/fetch idempotent AI evaluation report |
| Evaluation | `GET` | `/api/interviews/:id/report` | Owner | Poll evaluation status & retrieve report |
| Dashboard | `GET` | `/api/dashboard/stats` | Protected | Aggregated KPIs, recent 5, category & trend |
| Analytics | `GET` | `/api/analytics/overview` | Protected | Trends, topics, categories, completion & weak areas |

---

## 1. Health Module

### `GET /api/health`
- **Auth**: Public
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "InterviewMate AI API is running",
  "data": {
    "status": "ok",
    "environment": "production",
    "database": "connected",
    "uptimeSeconds": 142
  }
}
```

---

## 2. Authentication Module (`/api/auth`)

### `POST /api/auth/register`
- **Auth**: Public (rate limit: `20 / 15m`)
- **Validation**:
  - `name`: required string, `2–80` chars
  - `email`: required valid email (lowercased)
  - `password`: required string matching `/^\d{8,128}$/`
  - `targetRole` (optional, max `100`), `experienceLevel` (optional, max `50`), `bio` (optional, max `500`), `avatar` (optional `http`/`https` URL)
- **Request Body**:
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "password": "12345678",
  "targetRole": "Backend Developer",
  "experienceLevel": "Junior (0-2 yrs)",
  "bio": "Node.js and PostgreSQL developer"
}
```
- **Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Account registered successfully",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "674b1a0c9f1d2e3a4b5c6d7e",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "targetRole": "Backend Developer",
      "experienceLevel": "Junior (0-2 yrs)",
      "bio": "Node.js and PostgreSQL developer",
      "avatar": "",
      "createdAt": "2026-11-30T10:00:00.000Z",
      "updatedAt": "2026-11-30T10:00:00.000Z"
    }
  }
}
```
- **Error Codes**: `400` validation error, `409` duplicate email, `429` rate limit exceeded.

### `POST /api/auth/login`
- **Auth**: Public (rate limit: `20 / 15m`)
- **Request Body**:
```json
{
  "email": "alex@example.com",
  "password": "12345678"
}
```
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "674b1a0c9f1d2e3a4b5c6d7e",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "targetRole": "Backend Developer",
      "experienceLevel": "Junior (0-2 yrs)",
      "bio": "Node.js and PostgreSQL developer",
      "avatar": "",
      "createdAt": "2026-11-30T10:00:00.000Z",
      "updatedAt": "2026-11-30T10:00:00.000Z"
    }
  }
}
```
- **Error Codes**: `400` validation error (e.g., non-digit or `< 8`-digit password), `401` invalid credentials, `429` rate limit exceeded.

### `GET /api/auth/me`
- **Auth**: Protected (`Bearer JWT`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "User fetched successfully",
  "data": {
    "user": {
      "id": "674b1a0c9f1d2e3a4b5c6d7e",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "targetRole": "Backend Developer",
      "experienceLevel": "Junior (0-2 yrs)",
      "bio": "Node.js and PostgreSQL developer",
      "avatar": "",
      "createdAt": "2026-11-30T10:00:00.000Z",
      "updatedAt": "2026-11-30T10:00:00.000Z"
    }
  }
}
```
- **Error Codes**: `401` missing, invalid, or expired token.

---

## 3. Users Module (`/api/users`)

### `PUT /api/users/profile`
- **Auth**: Protected
- **Request Body** (all fields optional):
```json
{
  "name": "Alex Rivera",
  "targetRole": "Full Stack Engineer",
  "experienceLevel": "Mid-Level (2-5 yrs)",
  "bio": "Building scalable web services",
  "avatar": "https://example.com/avatar.png"
}
```
- **Response (`200 OK`)**: `{ "success": true, "message": "Profile updated successfully", "data": { "user": { ... } } }`
- **Error Codes**: `400` validation error, `401` unauthorized.

### `PUT /api/users/change-password`
- **Auth**: Protected
- **Validation**: `currentPassword` and `newPassword` must match `/^\d{8,128}$/` and `newPassword !== currentPassword`.
- **Request Body**:
```json
{
  "currentPassword": "12345678",
  "newPassword": "87654321"
}
```
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Password updated successfully",
  "data": null
}
```
- **Error Codes**: `400` validation error / matching passwords, `401` incorrect current password.

---

## 4. Interviews Module (`/api/interviews`)

### `GET /api/interviews`
- **Auth**: Protected (owner-scoped)
- **Query Params**:
  - `page` (int `>= 1`, default `1`)
  - `limit` (int `1..50`, default `10`)
  - `category` (`Technical` | `HR` | `DSA` | `DBMS` | `OOPS`)
  - `difficulty` (`Easy` | `Medium` | `Hard`)
  - `role` (substring search, case-insensitive, regex-escaped, max `100` chars)
  - `sortBy` (`date` | `score`, default `date`)
  - `sortOrder` (`asc` | `desc`, default `desc`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Interview history fetched successfully",
  "data": {
    "interviews": [
      {
        "_id": "674b20109f1d2e3a4b5c6d80",
        "jobRole": "Backend Developer",
        "category": "DBMS",
        "difficulty": "Medium",
        "status": "evaluated",
        "totalQuestions": 5,
        "timePerQuestion": 120,
        "overallScore": 82,
        "createdAt": "2026-11-30T12:00:00.000Z",
        "updatedAt": "2026-11-30T12:12:00.000Z",
        "completedAt": "2026-11-30T12:11:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```
- **Error Codes**: `400` invalid query parameter, `401` unauthorized.

### `POST /api/interviews`
- **Auth**: Protected
- **Validation**:
  - `jobRole`: string (`2–100` chars)
  - `category`: `Technical` | `HR` | `DSA` | `DBMS` | `OOPS`
  - `difficulty`: `Easy` | `Medium` | `Hard`
  - `totalQuestions`: integer `3..20`
  - `timePerQuestion` (optional, default `120`): integer `30..600` seconds
- **Request Body**:
```json
{
  "jobRole": "Backend Developer",
  "category": "Technical",
  "difficulty": "Medium",
  "totalQuestions": 3,
  "timePerQuestion": 120
}
```
- **Response (`201 Created`)** (`expectedKeyPoints` is omitted):
```json
{
  "success": true,
  "message": "Interview created and questions generated successfully",
  "data": {
    "interview": {
      "id": "674b20109f1d2e3a4b5c6d80",
      "user": "674b1a0c9f1d2e3a4b5c6d7e",
      "jobRole": "Backend Developer",
      "category": "Technical",
      "difficulty": "Medium",
      "totalQuestions": 3,
      "timePerQuestion": 120,
      "status": "created",
      "evaluationStatus": "idle",
      "evaluationError": "",
      "startedAt": null,
      "completedAt": null,
      "createdAt": "2026-11-30T12:00:00.000Z",
      "updatedAt": "2026-11-30T12:00:00.000Z"
    },
    "questions": [
      {
        "id": "674b20109f1d2e3a4b5c6d81",
        "interview": "674b20109f1d2e3a4b5c6d80",
        "order": 1,
        "text": "How do you design idempotent REST APIs for payment retries?",
        "topic": "API Design"
      }
    ]
  }
}
```
- **Error Codes**: `400` validation error, `401` unauthorized, `429` Gemini rate limit, `502`/`503`/`504` AI generation failure or timeout.

### `GET /api/interviews/:id`
- **Auth**: Protected (owner-only)
- **Response (`200 OK`)**: `{ "success": true, "message": "Interview fetched successfully", "data": { "interview": { ... }, "questions": [ ... ] } }`
- **Error Codes**: `400` invalid ObjectId, `401` unauthorized, `403` forbidden (not owner), `404` interview not found.

---

## 5. Live Session & Answers Module (`/api/interviews/:id/*`)

### `POST /api/interviews/:id/start`
- **Auth**: Protected (owner-only, idempotent while `created` or `in_progress`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Interview session started",
  "data": {
    "interview": {
      "id": "674b20109f1d2e3a4b5c6d80",
      "status": "in_progress",
      "startedAt": "2026-11-30T12:01:00.000Z"
    }
  }
}
```
- **Error Codes**: `400` already completed, `401` unauthorized, `403` forbidden, `404` not found.

### `GET /api/interviews/:id/session`
- **Auth**: Protected (owner-only)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Interview session fetched successfully",
  "data": {
    "interview": { "id": "674b20109f1d2e3a4b5c6d80", "status": "in_progress", "timePerQuestion": 120 },
    "questions": [
      { "id": "674b20109f1d2e3a4b5c6d81", "interview": "674b20109f1d2e3a4b5c6d80", "order": 1, "text": "...", "topic": "API Design" }
    ],
    "answers": [
      {
        "id": "674b20509f1d2e3a4b5c6d90",
        "interview": "674b20109f1d2e3a4b5c6d80",
        "question": "674b20109f1d2e3a4b5c6d81",
        "answerText": "Use client-supplied Idempotency-Key headers stored atomically...",
        "timeTaken": 45,
        "skipped": false,
        "submittedAt": "2026-11-30T12:01:45.000Z"
      }
    ],
    "progress": {
      "totalQuestions": 3,
      "answeredCount": 1,
      "skippedCount": 0,
      "completedCount": 1,
      "remainingCount": 2,
      "currentQuestionIndex": 1
    },
    "remainingTime": 120,
    "remainingSessionTime": 315
  }
}
```
- **Error Codes**: `400` invalid ObjectId, `401` unauthorized, `403` forbidden, `404` not found.

### `PUT /api/interviews/:id/answers`
- **Auth**: Protected (owner-only)
- **Validation**:
  - `questionId`: required MongoId belonging to `:id`
  - `skipped`: optional boolean (default `false`)
  - `answerText`: string (max `10000` chars); required non-empty unless `skipped === true`
  - `timeTaken`: optional integer `0..3600` seconds
- **Request Body**:
```json
{
  "questionId": "674b20109f1d2e3a4b5c6d81",
  "answerText": "B-Tree indexes support range scans efficiently...",
  "timeTaken": 45,
  "skipped": false
}
```
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Answer saved successfully",
  "data": {
    "answer": {
      "id": "674b20509f1d2e3a4b5c6d90",
      "interview": "674b20109f1d2e3a4b5c6d80",
      "question": "674b20109f1d2e3a4b5c6d81",
      "answerText": "B-Tree indexes support range scans efficiently...",
      "timeTaken": 45,
      "skipped": false,
      "submittedAt": "2026-11-30T12:01:45.000Z"
    }
  }
}
```
- **Error Codes**: `400` validation error or interview already completed, `401` unauthorized, `403` forbidden, `404` interview/question not found.

### `POST /api/interviews/:id/finish`
- **Auth**: Protected (owner-only, idempotent)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Interview completed successfully",
  "data": {
    "interview": { "id": "674b20109f1d2e3a4b5c6d80", "status": "completed", "completedAt": "2026-11-30T12:04:00.000Z" },
    "summary": {
      "totalQuestions": 3,
      "answeredCount": 2,
      "skippedCount": 1
    }
  }
}
```
- **Error Codes**: `400`, `401`, `403`, `404`.

---

## 6. AI Evaluation & Report Module (`/api/interviews/:id/*`)

### `POST /api/interviews/:id/evaluate`
- **Auth**: Protected (owner-only, idempotent)
- **Behavior**:
  - Returns existing `EvaluationReport` immediately without re-calling Gemini if already evaluated.
  - Uses an atomic lock (`evaluationStatus: "evaluating"`) and returns `202 Accepted` with `inProgress: true` if an evaluation is already running.
  - Otherwise evaluates all questions in one Gemini batch, clamps per-criteria scores (`0..10`), forces `0` on skipped/blank answers, computes `overallScore` (`0..100`) server-side, and marks interview `status: "evaluated"`.
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Interview evaluation report ready",
  "data": {
    "inProgress": false,
    "evaluationStatus": "completed",
    "evaluationError": "",
    "interview": { "id": "674b20109f1d2e3a4b5c6d80", "status": "evaluated" },
    "report": {
      "id": "674b21009f1d2e3a4b5c6da0",
      "overallScore": 76,
      "criteriaScores": {
        "technicalCorrectness": 7.5,
        "relevance": 8,
        "conceptualUnderstanding": 7,
        "communication": 8
      },
      "summary": "Clear explanation of core patterns with room to expand on trade-offs.",
      "strengths": ["Clear architectural structure"],
      "weaknesses": ["Include concrete edge-case metrics"],
      "recommendedTopics": ["Database Indexing", "Caching Strategies"],
      "questionEvaluations": [
        {
          "question": "674b20109f1d2e3a4b5c6d81",
          "score": 7.8,
          "feedback": "Strong answer covering idempotency keys and atomic writes.",
          "idealAnswer": "An ideal answer covers key storage TTLs, conflict handling, and retries.",
          "strengths": ["Mentioned atomic writes"],
          "improvements": ["Discuss key expiration policies"],
          "criteriaBreakdown": {
            "technicalCorrectness": 8,
            "relevance": 8,
            "conceptualUnderstanding": 7,
            "communication": 8
          }
        }
      ]
    },
    "items": [
      {
        "question": { "id": "674b20109f1d2e3a4b5c6d81", "order": 1, "text": "...", "topic": "API Design" },
        "answer": { "id": "674b20509f1d2e3a4b5c6d90", "answerText": "...", "skipped": false, "timeTaken": 45 },
        "evaluation": { "question": "674b20109f1d2e3a4b5c6d81", "score": 7.8, "feedback": "...", "idealAnswer": "..." }
      }
    ]
  }
}
```
- **Response (`202 Accepted` when in flight)**: `{ "success": true, "message": "Interview evaluation is currently in progress", "data": { "inProgress": true, "evaluationStatus": "evaluating", "report": null, "items": [...] } }`
- **Error Codes**: `400` interview not finished yet (`created` / `in_progress`), `401`, `403`, `404`, `429`/`502`/`503`/`504` Gemini error.

### `GET /api/interviews/:id/report`
- **Auth**: Protected (owner-only)
- **Response (`200 OK`)**: Returns `{ interview, evaluationStatus, evaluationError, report, items }` (for UI polling when `evaluationStatus === "evaluating"` or loading cached reports).
- **Error Codes**: `400`, `401`, `403`, `404`.

---

## 7. Dashboard & Analytics Module

### `GET /api/dashboard/stats`
- **Auth**: Protected (owner-scoped)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Dashboard stats fetched",
  "data": {
    "totalInterviews": 4,
    "completedInterviews": 3,
    "evaluatedInterviews": 3,
    "averageScore": 73.3,
    "bestScore": 90,
    "recentInterviews": [
      {
        "_id": "674b20109f1d2e3a4b5c6d80",
        "jobRole": "Backend Developer",
        "category": "DBMS",
        "difficulty": "Medium",
        "status": "evaluated",
        "totalQuestions": 5,
        "overallScore": 80,
        "createdAt": "2026-11-30T12:00:00.000Z",
        "updatedAt": "2026-11-30T12:12:00.000Z",
        "completedAt": "2026-11-30T12:11:00.000Z"
      }
    ],
    "categoryPerformance": [
      { "category": "DBMS", "avgScore": 80, "count": 1 }
    ],
    "scoreTrend": [
      { "date": "2026-11-30T12:12:00.000Z", "score": 80, "jobRole": "Backend Developer", "category": "DBMS" }
    ]
  }
}
```
- **Error Codes**: `401` unauthorized.

### `GET /api/analytics/overview`
- **Auth**: Protected (owner-scoped)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Analytics overview fetched",
  "data": {
    "scoreOverTime": [
      {
        "date": "2026-11-30T12:12:00.000Z",
        "score": 80,
        "jobRole": "Backend Developer",
        "category": "DBMS",
        "difficulty": "Medium"
      }
    ],
    "categoryPerformance": [
      {
        "category": "DBMS",
        "avgScore": 80,
        "count": 1,
        "avgTechnical": 8,
        "avgRelevance": 8,
        "avgConceptual": 8,
        "avgCommunication": 8
      }
    ],
    "topicPerformance": [
      {
        "topic": "Database Indexing",
        "avgScore": 8,
        "count": 2,
        "category": "DBMS"
      }
    ],
    "completionStats": {
      "created": 0,
      "in_progress": 1,
      "completed": 0,
      "evaluated": 3,
      "total": 4,
      "started": 4,
      "completedTotal": 3,
      "evaluatedTotal": 3
    },
    "weakAreas": [
      {
        "topic": "Concurrency Control",
        "avgScore": 5.5,
        "count": 1,
        "category": "DBMS"
      }
    ],
    "criteriaAverages": {
      "technicalCorrectness": 7.5,
      "relevance": 8,
      "conceptualUnderstanding": 7.2,
      "communication": 7.8
    }
  }
}
```
- **Error Codes**: `401` unauthorized.
