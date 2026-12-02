# Phase 3: Frontend Design System, Layout, and Authentication UI

## 1. What Was Built
Phase 3 delivers the React (Vite) frontend foundation, dark SaaS design system, authentication state management, protected routing, responsive dashboard layout, and user-facing auth/profile pages for **InterviewMate AI**:

- **Design System (`client/src/components/ui/`)**:
  - `Button`: Supports `primary`, `secondary`, `outline`, `ghost`, and `danger` variants, `sm`/`md`/`lg` sizes, `loading` spinner state, `leftIcon`/`rightIcon`, `fullWidth`, focus rings, and Framer Motion tap micro-interaction.
  - `Input`: Supports `input` and `textarea` modes, labels, required indicators, `leftIcon`, `rightElement` (e.g., password visibility toggle), error/hint messaging, and accessible `aria-invalid` / `aria-describedby` attributes.
  - `Select`: Custom-styled dark select dropdown with label, options, placeholder, chevron icon, and error/hint messaging.
  - `Card`: Composable card container (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) with optional hover highlight.
  - `Modal`: Accessible animated modal dialog with Escape key close, backdrop click handling, scroll locking, and footer slot.
  - `Badge`: Status pills (`default`, `brand`, `success`, `warning`, `danger`, `info`) with optional status dot.
  - `Spinner`: Sized loading indicator (`xs`–`xl`) with accessible screen-reader text.
  - `Skeleton`: Pulse shimmer placeholders (`text`, `title`, `circle`, `rect`, `card`).
  - `EmptyState`: Consistent placeholder container with icon, title, description, and action slot.
- **Auth State & Axios Interceptors (`AuthContext.jsx`, `api/axios.js`)**:
  - Persists JWT token in `localStorage` (`interviewmate_token`).
  - Loads the current user via `GET /api/auth/me` on app start (`loadUser`).
  - Axios request interceptor automatically attaches `Authorization: Bearer <token>`.
  - Axios response interceptor detects `401` on authenticated endpoints (excluding credential attempts like `/auth/login`, `/auth/register`, and `/users/change-password`), clears the stored token, and triggers logout via the registered unauthorized handler.
- **Routing (`App.jsx`, `ProtectedRoute.jsx`, `PublicRoute.jsx`)**:
  - Public landing route `/`
  - `PublicRoute` guest-only routes: `/login`, `/register` (redirects authenticated users to `/dashboard`)
  - `ProtectedRoute` authenticated routes wrapped in `DashboardLayout`: `/dashboard`, `/profile`, `/interview/new`, `/history`, `/analytics`
  - Fallback `NotFoundPage` (`*`)
- **Responsive Layout (`DashboardLayout.jsx`)**:
  - Collapsible desktop sidebar (`Dashboard`, `New Interview`, `History`, `Analytics`, `Profile`), mobile slide-out drawer, sticky topbar with user avatar/initials dropdown menu, and sign-out action.
- **Pages & Global UX**:
  - `LandingPage`, `LoginPage`, `RegisterPage`, `DashboardPage` (placeholder driven by live user profile), `ProfilePage` (edit profile details + change password), `PlaceholderPage` (for upcoming `/interview/new`, `/history`, `/analytics`), and `NotFoundPage`.
  - Global `react-hot-toast` notifications, `Framer Motion` `PageTransition` animations, and `ErrorBoundary`.

---

## 2. Folder / File Map
```
interviewmate-ai/client/
├── .env.example
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── App.jsx
    ├── index.css
    ├── main.jsx
    ├── api/
    │   ├── auth.api.js
    │   ├── axios.js
    │   └── user.api.js
    ├── components/
    │   ├── common/
    │   │   ├── BrandLogo.jsx
    │   │   ├── ErrorBoundary.jsx
    │   │   └── PageTransition.jsx
    │   └── ui/
    │       ├── Badge.jsx
    │       ├── Button.jsx
    │       ├── Card.jsx
    │       ├── EmptyState.jsx
    │       ├── Input.jsx
    │       ├── Modal.jsx
    │       ├── Select.jsx
    │       ├── Skeleton.jsx
    │       ├── Spinner.jsx
    │       └── index.js
    ├── context/
    │   └── AuthContext.jsx
    ├── hooks/
    │   └── useAuth.js
    ├── layouts/
    │   └── DashboardLayout.jsx
    ├── pages/
    │   ├── DashboardPage.jsx
    │   ├── LandingPage.jsx
    │   ├── LoginPage.jsx
    │   ├── NotFoundPage.jsx
    │   ├── PlaceholderPage.jsx
    │   ├── ProfilePage.jsx
    │   └── RegisterPage.jsx
    ├── routes/
    │   ├── ProtectedRoute.jsx
    │   └── PublicRoute.jsx
    └── utils/
        ├── cn.js
        └── errorParser.js
```

---

## 3. How the Data Flows

### App Initialization & Session Persistence
1. `AuthProvider` mounts and initializes `token` from `localStorage`.
2. `useEffect` invokes `loadUser()`. If a token exists, `authApi.getMe()` sends `GET /api/auth/me` (with the Axios request interceptor attaching `Authorization: Bearer <token>`).
3. On `200`, `user` is populated in context and `loading` becomes `false`, allowing `ProtectedRoute` to render the requested route or `PublicRoute` to redirect to `/dashboard`.
4. If the token is invalid/expired (`401`), the interceptor and `loadUser` clear `localStorage` and reset `user` and `token` to `null`, redirecting protected routes to `/login`.

### Login, Register & Profile Updates
1. Form components (`LoginPage`, `RegisterPage`, `ProfilePage`) validate inputs client-side before sending requests.
2. On submit, `AuthContext` (`login`/`register`) or `userApi` (`updateProfile`/`changePassword`) sends the API request through `axios.js`.
3. On success, `AuthContext` updates `user`/`token`, persists the token if applicable, displays a toast via `react-hot-toast`, and navigates to `/dashboard`.
4. On failure, `parseApiError()` extracts the server's `message` and any field-level `data.errors` array so both inline field errors and a form alert banner render cleanly.

---

## 4. Key Decisions and Why
1. **Separate `unauthorizedHandler` Callback in `axios.js`**: Instead of calling `window.location.href = '/login'` inside the Axios response interceptor (which forces hard page reloads and loses React state) or triggering logout on failed login attempts (`401 Invalid credentials`), the interceptor ignores credential endpoints and delegates session-expiry 401s to `AuthContext` via `setUnauthorizedHandler`.
2. **Centralized `parseApiError` Utility**: Normalizes backend `{ success, message, data: { errors: [{ field, message }] } }` responses into `{ message, fieldErrors }`, letting every form map server validation errors straight onto matching inputs without duplicating parsing code.
3. **Composable UI Primitives with Barrel Export**: Building `Button`, `Input`, `Select`, `Card`, `Modal`, `Badge`, `Spinner`, `Skeleton`, and `EmptyState` in `src/components/ui` keeps styling, focus rings, and dark-theme tokens consistent across all upcoming phases.
4. **Placeholder Pages Driven by Live User State**: `DashboardPage` reads `user.name`, `user.targetRole`, `user.experienceLevel`, and `user.email` from `AuthContext` and renders `EmptyState` placeholders for interview history and analytics rather than inventing hardcoded/static mock metrics.

---

## 5. How to Demo It
1. **Start Backend & MongoDB**:
   - In `interviewmate-ai/server`, copy `.env.example` to `.env`, configure `MONGO_URI` and `JWT_SECRET`, and run `npm run dev`.
2. **Start Frontend**:
   ```bash
   cd interviewmate-ai/client
   cp .env.example .env
   npm install
   npm run dev
   ```
3. **Walkthrough**:
   - Open `http://localhost:5173` to show the dark SaaS **Landing Page**.
   - Try visiting `http://localhost:5173/dashboard` directly to demonstrate **ProtectedRoute** redirecting to `/login`.
   - Click **Create one** (`/register`), submit empty fields to show client-side validation, then register a new user -> redirects to `/dashboard`.
   - Refresh the browser on `/dashboard` to prove session persistence via `localStorage` + `/api/auth/me`.
   - Navigate to `/profile` via the sidebar, update `targetRole`, `experienceLevel`, `bio`, and `name`, save, and refresh to show DB persistence.
   - Update password in the **Security** card, sign out from the topbar user menu, verify old password fails with `"Invalid credentials"`, and sign back in with the new password.
   - Resize the browser to mobile width to demonstrate the responsive topbar and animated navigation drawer.

---

## 6. 5 Likely Interview / Viva Questions with Answers

1. **Why do you persist the JWT in `localStorage` instead of React state alone, and what happens on page refresh?**
   - React state resets on a full browser refresh. Storing the token in `localStorage` lets `AuthContext` recover the token on mount and call `GET /api/auth/me` inside `loadUser()` to re-hydrate the `user` object from MongoDB while showing a loading spinner until verification finishes.

2. **How do you avoid logging the user out or triggering a redirect loop when a user enters a wrong password on `/login`?**
   - Both an expired session and a wrong password return HTTP `401`. In `axios.js`, the response interceptor checks `requestUrl` and skips the global unauthorized logout handler for credential-submission endpoints (`/auth/login`, `/auth/register`, `/users/change-password`), letting the form display `"Invalid credentials"` directly.

3. **How do `ProtectedRoute` and `PublicRoute` handle the brief period while `loadUser()` is still verifying the token?**
   - Both wrappers check `loading` from `useAuth()` first and render a full-screen `Spinner` while `GET /api/auth/me` is in flight. Without that guard, `ProtectedRoute` would prematurely redirect an authenticated user to `/login` on page refresh before `user` finishes loading.

4. **Why wrap the application in a React `ErrorBoundary` in addition to `try/catch` around API calls?**
   - `try/catch` and Axios interceptors handle asynchronous network failures, whereas an `ErrorBoundary` catches synchronous JavaScript exceptions during rendering, lifecycle methods, or hooks in child components—preventing a blank white screen and offering a recovery button.

5. **How does the frontend map `express-validator` errors from the backend onto specific form inputs?**
   - The backend returns `{ success: false, message: 'Validation failed', data: { errors: [{ field, message }] } }`. `parseApiError()` converts that array into a `{ [field]: message }` dictionary that `LoginPage`, `RegisterPage`, and `ProfilePage` merge into their form `errors` state, displaying each message directly beneath its corresponding `<Input>` or `<Select>`.
