# UrbanCool AI Deployment Guide (All Free Tiers)

Follow these steps in order:

## 1. Deploy Backend to Render (Free Docker Web Service)
1. Go to [dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Web Service**.
2. Connect your `urbancool-ai` GitHub repository.
3. Configure the service:
   - **Name**: `urbancool-ai-api`
   - **Root Directory**: `backend`
   - **Runtime**: **Docker**
   - **Instance Type**: **Free** (512 MB RAM; sleeps after 15 min idle, kept warm by the 10-min cron)
4. Under **Environment Variables**, add:
   - `FRONTEND_ORIGIN`: `http://localhost:5173` (you will update this to your Vercel URL in Step 4)
   - `CRON_SECRET`: a strong random string (e.g. `openssl rand -hex 24`)
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: paste the **entire JSON content** of `backend/firebase-service-account.json`
   - `CACHE_DIR`: `/app/cache`
   - `TEST_MODE`: `false`
5. Click **Create Web Service** and wait for the Docker build to go **Live**.
6. Copy your Render URL (e.g. `https://urbancool-ai-api.onrender.com`) and verify `<your-render-url>/api/health` returns `{"status":"ok"}`.

## 2. Deploy Frontend to Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your `urbancool-ai` GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (`Build Command`: `npm run build`, `Output Directory`: `dist`).
4. Under **Environment Variables**, add:
   - `VITE_API_BASE_URL` = your Render URL (no trailing slash, e.g. `https://urbancool-ai-api.onrender.com`)
   - `VITE_FIREBASE_API_KEY` = from `frontend/.env`
   - `VITE_FIREBASE_AUTH_DOMAIN` = from `frontend/.env`
   - `VITE_FIREBASE_PROJECT_ID` = `urbancool-ai-f822a`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` = from `frontend/.env`
   - `VITE_FIREBASE_APP_ID` = from `frontend/.env`
   - `VITE_FIREBASE_VAPID_KEY` = from `frontend/.env`
5. Click **Deploy** and copy your Vercel URL (e.g. `https://urbancool-ai.vercel.app`).

## 3. Configure GitHub Actions Cron Secrets
1. Open your GitHub repository -> **Settings -> Secrets and variables -> Actions -> New repository secret**.
2. Add:
   - `BACKEND_URL` = your Render URL (no trailing slash)
   - `CRON_SECRET` = the exact same `CRON_SECRET` value you set on Render
3. Go to **Actions -> UrbanCool Alerts Cron -> Run workflow** to verify a green run (the workflow pings `/api/health` first and runs every 10 minutes to keep the free Render service awake).

## 4. Update Backend CORS Origin
1. Go back to your Render service -> **Environment**.
2. Update `FRONTEND_ORIGIN` to your Vercel URL (or comma-separated `https://urbancool-ai.vercel.app,http://localhost:5173`).
3. Save changes (Render will redeploy automatically), then test the live Vercel URL on your phone.

## 5. Deploy Firestore Security Rules
In Firebase Console -> **Firestore Database -> Rules**, paste the contents of `firestore.rules` (which denies all client reads/writes) and click **Publish**.
