# InterviewMate AI — REST API Reference

Base URL: `http://localhost:5000/api` (or `https://<your-backend-host>/api`)

All responses share a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {}
}
```
Protected routes require:
```http
Authorization: Bearer <jwt_token>
```

---

## 1. Health Module

### `GET /health`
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

### `POST /auth/register`
- **Auth**: Public (rate-limited: 20 req / 15 min)
- **Request Body**:
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "password": "Password123",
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
      "id": "674...",
      "name": "Alex Rivera",
      "email": "alex@example.com",
      "targetRole": "Backend Developer",
      "experienceLevel": "Junior (0-2 yrs)",
      "bio": "Node.js and PostgreSQL developer",
      "avatar": "",
      "createdAt": "2026-11-30T10:00:00.000Z"
    }
  }
}
```
- **Error Codes**: `400` validation error, `409` duplicate email, `429` rate limit exceeded.

### `POST /auth/login`
- **Auth**: Public (rate-limited: 20 req / 15 min)
- **Request Body**:
```json
{
  "email": "alex@example.com",
  "password": "Password123"
}
```
- **Response (`200 OK`)**: `{ success: true, message: "Login successful", data: { token, user } }`
- **Error Codes**: `400` validation error, `401` invalid credentials, `429` rate limit exceeded.

### `GET /auth/me`
- **Auth**: Protected (`Bearer JWT`)
- **Response (`200 OK`)**: `{ success: true, message: "User fetched successfully", data: { user } }`
- **Error Codes**: `401` missing/expired/invalid token.

---

## 3. Users Module (`/api/users`)

### `PUT /users/profile`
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
- **Response (`200 OK`)**: `{ success: true, message: "Profile updated successfully", data: { user } }`
- **Error Codes**: `400` validation error, `401` unauthorized.

### `PUT /users/change-password`
- **Auth**: Protected
- **Request Body**:
```json
{
  "currentPassword": "Password123",
  "newPassword": "NewPassword456"
}
```
- **Response (`200 OK`)**: `{ success: true, message: "Password updated successfully", data: null }`
- **Error Codes**: `400` validation error / same password, `401` incorrect current password.

---

## 4. Interviews Module (`/api/interviews`)

### `GET /interviews`
- **Auth**: Protected (owner-scoped)
- **Query Params**:
  - `page` (int >= 1, default `1`)
  - `limit` (int `1..50`, default `10`)
  - `category` (`Technical` | `HR` | `DSA` | `DBMS` | `OOPS`)
  - `difficulty` (`Easy` | `Medium` | `Hard`)
  - `role` (substring search, case-insensitive)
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
        "_id": "674...",
        "jobRole": "Backend Developer",
        "category": "DBMS",
        "difficulty": "Medium",
        "status": "evaluated",
        "totalQuestions": 5,
        "timePerQuestion": 120,
        "overallScore": 82,
        "createdAt": "2026-11-30T12:00:00.000Z"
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
- **Error Codes**: `400` invalid query param, `401` unauthorized.

### `POST /interviews`
- **Auth**: Protected
- **Request Body**:
```json
{
  "jobRole": "Backend Developer",
  "category": "Technical",
  "difficulty": "Medium",
  "totalQuestions": 5,
  "timePerQuestion": 120
}
```
- **Response (`201 Created`)**: Returns `{ interview, questions }` (note: `expectedKeyPoints` is intentionally excluded).
- **Error Codes**: `400` validation error, `401` unauthorized, `429`/`502`/`503`/`504` Gemini generation error.

### `GET /interviews/:id`
- **Auth**: Protected (owner-only)
- **Response (`200 OK`)**: `{ interview, questions }` without `expectedKeyPoints`.
- **Error Codes**: `400` invalid ObjectId, `401` unauthorized, `403` not owner, `404` not found.

---

## 5. Live Session & Answers Module (`/api/interviews/:id/*`)

### `POST /interviews/:id/start`
- **Auth**: Protected (owner-only, idempotent)
- **Response (`200 OK`)**: Sets `status: "in_progress"` and `startedAt`, returns `{ interview }`.
- **Error Codes**: `400` already completed, `403` forbidden, `404` not found.

### `GET /interviews/:id/session`
- **Auth**: Protected (owner-only)
- **Response (`200 OK`)**: Returns `{ interview, questions, answers, progress, remainingTime, remainingSessionTime }`.
- **Error Codes**: `401`, `403`, `404`.

### `PUT /interviews/:id/answers`
- **Auth**: Protected (owner-only)
- **Request Body**:
```json
{
  "questionId": "674...",
  "answerText": "B-Tree indexes support range scans efficiently...",
  "timeTaken": 45,
  "skipped": false
}
```
- **Response (`200 OK`)**: Upserts answer for `(interview, question)` and returns `{ answer }`.
- **Error Codes**: `400` validation error or interview already completed, `403` forbidden, `404` interview/question not found.

### `POST /interviews/:id/finish`
- **Auth**: Protected (owner-only, idempotent)
- **Response (`200 OK`)**: Marks interview `completed`, auto-creates `skipped: true` records for unanswered questions, returns `{ interview, summary: { totalQuestions, answeredCount, skippedCount } }`.
- **Error Codes**: `401`, `403`, `404`.

---

## 6. AI Evaluation & Report Module (`/api/interviews/:id/*`)

### `POST /interviews/:id/evaluate`
- **Auth**: Protected (owner-only, idempotent)
- **Response (`200 OK` or `202 Accepted` if evaluation already in progress)**:
  - Runs single-batch Gemini evaluation if no `EvaluationReport` exists, clamps criteria scores (`0..10`), enforces `0` on skipped/empty answers, computes `overallScore` (`0..100`) server-side, sets interview `status: "evaluated"`, and returns `{ evaluationStatus, inProgress, interview, report, items }`.
- **Error Codes**: `400` interview not finished yet, `403` forbidden, `404` not found, `502`/`503`/`504` Gemini evaluation error.

### `GET /interviews/:id/report`
- **Auth**: Protected (owner-only)
- **Response (`200 OK`)**: Returns `{ evaluationStatus, evaluationError, interview, report, items }`.
- **Error Codes**: `401`, `403`, `404`.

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
    "recentInterviews": [],
    "categoryPerformance": [{ "category": "DBMS", "avgScore": 80, "count": 1 }],
    "scoreTrend": [{ "date": "2026-11-30T...", "score": 80, "jobRole": "Backend Developer", "category": "DBMS" }]
  }
}
```
- **Error Codes**: `401` unauthorized.

### `GET /api/analytics/overview`
- **Auth**: Protected (owner-scoped)
- **Response (`200 OK`)**:
  - Returns `{ scoreOverTime, categoryPerformance, topicPerformance, completionStats, weakAreas, criteriaAverages }`.
- **Error Codes**: `401` unauthorized.
