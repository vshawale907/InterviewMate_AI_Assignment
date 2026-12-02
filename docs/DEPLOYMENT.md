# Production Deployment Guide

This guide walks through deploying **InterviewMate AI** across:
- **Database**: MongoDB Atlas (M0 Free Tier)
- **Backend API**: Render or Railway (`server`)
- **Frontend SPA**: Vercel or Netlify (`client`)

---

## 1. Database: MongoDB Atlas

1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a new cluster (e.g., M0 Free).
2. Navigate to **Security -> Database Access** -> **Add New Database User** with `readWriteAnyDatabase` (or `readWrite` on `interviewmate-ai`). Save the username and password.
3. Navigate to **Security -> Network Access** -> **Add IP Address** -> select **Allow Access from Anywhere** (`0.0.0.0/0`) so your cloud backend host can connect.
4. Click **Database -> Connect -> Drivers** and copy the SRV URI:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/interviewmate-ai?retryWrites=true&w=majority
   ```

---

## 2. Backend: Render (or Railway)

### Render Web Service Setup
1. Create a **New Web Service** connected to your GitHub repository.
2. Configure build settings:
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Set the following **Environment Variables** on Render/Railway:

| Variable | Example / Value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Disables dev stack logging and enables prod behavior |
| `PORT` | `5000` (or platform-injected) | Render injects `PORT` automatically |
| `MONGO_URI` | `mongodb+srv://...` | From Step 1 |
| `JWT_SECRET` | `<64-char random hex>` | Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `https://your-app.vercel.app` | Exact deployed frontend URL (comma-separated if multiple; no wildcard `*`) |
| `GEMINI_API_KEY` | `<your-gemini-key>` | From Google AI Studio |
| `GEMINI_MODEL` | `gemini-3.6-flash` | Required primary model identifier |
| `GEMINI_FALLBACK_MODELS` | `gemini-3.5-flash,gemini-3-flash-preview,gemini-3.8-flash` | Optional automatic failover models |
| `GEMINI_TIMEOUT_MS` | `45000` | Gives Gemini sufficient headroom for 10–20 question batches |

4. Deploy and confirm `GET https://<your-backend-url>/api/health` returns:
   `{ "success": true, "data": { "status": "ok", "database": "connected" } }`.

*(For Railway: create a New Project -> Deploy from GitHub -> set Root Directory to `server`, Start Command `npm start`, and add the same environment variables.)*

---

## 3. Frontend: Vercel (or Netlify)

SPA fallback routing is pre-configured for both providers:
- **Vercel**: [client/vercel.json](../client/vercel.json) rewrites all routes to `/index.html`.
- **Netlify**: [client/public/_redirects](../client/public/_redirects) serves `/* /index.html 200`.

### Option A: Vercel
1. Import the GitHub repository in [Vercel](https://vercel.com/).
2. Set **Root Directory** to `client`.
3. Verify settings (auto-detected via Vite):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Set **Environment Variables**:

| Variable | Example / Value |
| --- | --- |
| `VITE_API_URL` | `https://<your-backend-url>/api` |

5. Deploy and copy your Vercel URL (e.g., `https://interviewmate-ai.vercel.app`).

### Option B: Netlify
1. Click **Add new site -> Import an existing project** in [Netlify](https://www.netlify.com/).
2. Set:
   - **Base directory**: `client`
   - **Build command**: `npm run build`
   - **Publish directory**: `client/dist`
3. Add Environment Variable:
   - `VITE_API_URL=https://<your-backend-url>/api`
4. Deploy.

---

## 4. Final CORS & Smoke Verification

1. Ensure the backend `CLIENT_URL` environment variable matches your exact deployed Vercel/Netlify domain (e.g., `https://interviewmate-ai.vercel.app`, without relying on wildcards). If you support both a custom domain and preview domain, separate them with a comma:
   `CLIENT_URL=https://interviewmate-ai.vercel.app,https://interviewmate.yourdomain.com`
2. Open the deployed frontend URL, register a fresh user, refresh `/dashboard` and `/history` directly (verifying SPA fallback routing returns `200 OK`, not `404`), and run one end-to-end interview through report generation.
