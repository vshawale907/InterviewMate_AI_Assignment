# Phase 2: Authentication and User APIs (Backend)

## 1. What Was Built
Phase 2 delivers the complete authentication and user-profile backend for **InterviewMate AI**:
- **User Mongoose Model (`User.js`)**: Stores `name`, `email` (unique, lowercase), `password` (`select: false`, hashed via `bcrypt` pre-save hook), `targetRole`, `experienceLevel`, `bio`, `avatar`, and `timestamps`, plus a `comparePassword` instance method and a `toJSON` transform that strips `password` and `__v`.
- **Authentication & User Endpoints**:
  - `POST /api/auth/register` — Registers a new user, hashes password, returns `{ user, token }` (`201`).
  - `POST /api/auth/login` — Authenticates credentials, returns `{ user, token }` (`200`) or generic `"Invalid credentials"` (`401`).
  - `GET /api/auth/me` — Protected endpoint returning the currently authenticated user (`200`).
  - `PUT /api/users/profile` — Protected endpoint allowing updates to whitelisted profile fields (`name`, `targetRole`, `experienceLevel`, `bio`, `avatar`).
  - `PUT /api/users/change-password` — Protected endpoint verifying `currentPassword` and hashing `newPassword` via `user.save()`.
  - `GET /api/health` — Health check endpoint.
- **JWT Protection Middleware (`protect`)**: Parses `Authorization: Bearer <token>`, verifies JWT signature and expiry, handles expired (`TokenExpiredError`) and invalid tokens with `401` responses, and attaches `req.user`.
- **Request Validation (`validators/` + `validate` middleware)**: `express-validator` chains for every endpoint paired with a shared `validate` middleware returning structured field-level errors (`{ success: false, message: 'Validation failed', data: { errors: [{ field, message }] } }`).
- **Security Hardening**: `helmet` security headers, `cors` locked to `CLIENT_URL`, general `/api` rate limiter, stricter `/api/auth` rate limiter (`20` requests / 15 min), generic `"Invalid credentials"` on login failures, and zero password exposure in any response.
- **REST Client Documentation**: `docs/api/auth.http` with ready-to-run requests covering every endpoint and error case.

---

## 2. Folder / File Map
```
interviewmate-ai/
├── .gitignore
├── docs/
│   ├── PROJECT_CONTEXT.md
│   ├── api/
│   │   └── auth.http
│   └── phases/
│       └── phase-2.md
└── server/
    ├── .env.example
    ├── package.json
    └── src/
        ├── app.js
        ├── server.js
        ├── config/
        │   ├── db.js
        │   └── env.js
        ├── controllers/
        │   ├── auth.controller.js
        │   └── user.controller.js
        ├── middleware/
        │   ├── auth.middleware.js
        │   ├── error.middleware.js
        │   ├── rateLimiter.middleware.js
        │   └── validate.middleware.js
        ├── models/
        │   └── User.js
        ├── routes/
        │   ├── auth.routes.js
        │   └── user.routes.js
        ├── services/
        │   ├── auth.service.js
        │   └── user.service.js
        ├── utils/
        │   ├── AppError.js
        │   ├── apiResponse.js
        │   └── asyncHandler.js
        └── validators/
            ├── auth.validator.js
            └── user.validator.js
```

---

## 3. How the Data Flows

### Registration & Login Flow
1. Client sends JSON payload to `POST /api/auth/register` or `POST /api/auth/login`.
2. `authRateLimiter` checks request quota for `/api/auth`.
3. `express-validator` rules normalize/validate fields; `validate` returns `400` with `{ field, message }` items if invalid.
4. Controller calls `auth.service.js`:
   - On **register**: checks email uniqueness (`409` if taken), calls `User.create(...)` (triggering `pre('save')` `bcrypt` hashing), signs a JWT containing `{ id }`, and returns `{ user, token }` via `formatUserResponse`.
   - On **login**: queries `User.findOne({ email }).select('+password')`, verifies password with `user.comparePassword(password)`, throws `401 Invalid credentials` on mismatch, signs a JWT, and returns `{ user, token }`.
5. `sendSuccess` wraps the response in `{ success: true, message, data }`.

### Protected Route & Profile / Password Flow
1. Client sends `Authorization: Bearer <token>` to `GET /api/auth/me`, `PUT /api/users/profile`, or `PUT /api/users/change-password`.
2. `protect` middleware verifies the JWT against `JWT_SECRET`, distinguishes `TokenExpiredError` from malformed/invalid tokens (`401`), fetches the user (without `password`), and attaches `req.user`.
3. `updateProfile` whitelists only allowed profile fields (`name`, `targetRole`, `experienceLevel`, `bio`, `avatar`), ignoring disallowed fields such as `email` or `password`.
4. `changePassword` loads the user with `.select('+password')`, checks `currentPassword`, assigns `user.password = newPassword`, and calls `user.save()` so the Mongoose `pre('save')` hook hashes the new password.

---

## 4. Key Decisions and Why
1. **Thin Controllers + Dedicated Service Layer**: Controllers only extract HTTP inputs and call `sendSuccess`, while business logic (hashing checks, JWT signing, field whitelisting) lives in `services/`. This keeps routes testable and avoids coupling domain logic to Express.
2. **Defense-in-Depth Against Password Leakage**: `password` uses `select: false` in Mongoose, a `toJSON` schema transform strips `password`, and `formatUserResponse()` explicitly maps safe fields—preventing accidental leaks even right after `User.create()` when the in-memory Mongoose document still holds the hashed field.
3. **Explicit `user.save()` for Password Updates**: `changeUserPassword` uses `findById` + `user.save()` instead of `findByIdAndUpdate` because Mongoose `pre('save')` hooks do not run on `findByIdAndUpdate`.
4. **Strict CORS Origin Callback**: Using a custom `origin` function in `cors()` checks `origin === env.clientUrl` and rejects unknown browser origins with `403`, rather than blindly emitting an `Access-Control-Allow-Origin` header.
5. **Dual-Tier Rate Limiting**: General `/api` routes allow 100 requests per 15 minutes while `/api/auth` is tightened to 20 requests per 15 minutes to mitigate credential stuffing and brute-force attacks.
6. **Generic Login Failure Message**: Both unknown emails and wrong passwords return `401` with `"Invalid credentials"`, preventing attackers from enumerating registered email addresses.

---

## 5. How to Demo It
1. **Configure Environment**:
   ```bash
   cd interviewmate-ai/server
   cp .env.example .env
   # Ensure MongoDB is running and JWT_SECRET is set in .env
   ```
2. **Install & Start Server**:
   ```bash
   npm install
   npm run dev
   ```
3. **Run Requests via REST Client**:
   - Open `docs/api/auth.http` in VS Code (with the **REST Client** extension).
   - Run **1. Register a new user** (`201`).
   - Run **2. Login user** (`200`) — `@authToken` is automatically captured from the login response.
   - Run **3. Get current authenticated user (`/me`)** (`200`).
   - Run **4. Update user profile** (`200`) and verify changes in `/me`.
   - Run **5. Change password** (`200`), then test **6. Login with new password** (`200`).
   - Run **7–10** to demonstrate wrong-password `401`, validation `400` field errors, and missing/invalid token `401`.

---

## 6. 5 Likely Interview / Viva Questions with Answers

1. **Why does `User.findOne({ email }).select('+password')` need `.select('+password')` during login, and why wasn't `select: false` enough on `User.create()`?**
   - Setting `select: false` excludes `password` from default query projections (`find`, `findOne`, `findById`), so login must explicitly opt in with `.select('+password')` to compare hashes. However, `User.create()` returns the newly constructed document instance in memory where `password` is still present before serialization—so adding a `toJSON` transform and an explicit response mapper (`formatUserResponse`) guarantees it is never serialized in HTTP responses.

2. **Why did you use `user.save()` instead of `User.findByIdAndUpdate()` when changing a user's password?**
   - Mongoose `pre('save')` middleware hooks only execute on `.save()` and `.create()`, not on query-based updates like `findByIdAndUpdate`. Calling `user.save()` ensures `this.isModified('password')` is true and the `bcrypt` hashing hook runs automatically.

3. **Why return `"Invalid credentials"` for both an unregistered email and a wrong password?**
   - Returning different messages (e.g., `"User not found"` vs `"Wrong password"`) allows an attacker to probe which email addresses exist in the database (account enumeration). A uniform `401 Invalid credentials` message closes that side channel.

4. **How does the `protect` middleware handle different JWT failure modes?**
   - `jwt.verify` throws `TokenExpiredError` when a token's `exp` claim has passed and `JsonWebTokenError` when a signature or format is invalid. Catching and distinguishing them lets the API tell the client `"Token has expired, please log in again"` vs `"Invalid authentication token"` while still checking that the referenced user still exists in MongoDB.

5. **How do you prevent mass-assignment attacks on `PUT /api/users/profile`?**
   - Instead of passing `req.body` directly into `findByIdAndUpdate`, `updateUserProfile` iterates over an explicit `ALLOWED_PROFILE_FIELDS` whitelist (`name`, `targetRole`, `experienceLevel`, `bio`, `avatar`), so fields like `email`, `password`, or any future `role` field cannot be overwritten via the profile endpoint.
