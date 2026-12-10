# UrbanCool AI Deployment Guide (All Free Tiers)

Follow these steps in order:

## 1. Deploy Backend to Hugging Face Spaces (Docker)
1. Go to [huggingface.co/spaces](https://huggingface.co/spaces) -> **Create new Space**.
2. Name it (e.g. `urbancool-ai-api`), select **Docker** as the Space SDK, choose **Blank** template, and **CPU basic (free)**.
3. Push the `backend/` folder contents (`Dockerfile`, `requirements.txt`, `app/`) to the Space's git repo (or connect via GitHub / HF CLI).
4. In the Space **Settings -> Variables and secrets**, add these **Secrets**:
   - `FRONTEND_ORIGIN`: `http://localhost:5173` (you will update this to your Vercel URL in Step 4)
   - `CRON_SECRET`: a strong random string (e.g. `openssl rand -hex 24`)
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: paste the **entire single-line or raw JSON content** of `backend/firebase-service-account.json`
   - `CACHE_DIR`: `/app/cache`
   - `TEST_MODE`: `false`
5. Wait for the Space to build and show **Running**. Copy your Space's direct URL, e.g.:
   `https://<your-username>-urbancool-ai-api.hf.space`
6. Verify it works by opening `<your-space-url>/api/health` -> `{"status":"ok"}`.

## 2. Deploy Frontend to Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your `urbancool-ai` GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (`Build Command`: `npm run build`, `Output Directory`: `dist`).
4. Under **Environment Variables**, add:
   - `VITE_API_BASE_URL` = your Hugging Face Space URL (no trailing slash, e.g. `https://<your-username>-urbancool-ai-api.hf.space`)
   - `VITE_FIREBASE_API_KEY` = from `frontend/.env`
   - `VITE_FIREBASE_AUTH_DOMAIN` = from `frontend/.env`
   - `VITE_FIREBASE_PROJECT_ID` = `urbancool-ai-f822a`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` = from `frontend/.env`
   - `VITE_FIREBASE_APP_ID` = from `frontend/.env`
   - `VITE_FIREBASE_VAPID_KEY` = from `frontend/.env`
5. Click **Deploy**. Once finished, copy your Vercel production URL (e.g. `https://urbancool-ai.vercel.app`).

## 3. Configure GitHub Actions Cron Secrets
1. Open your GitHub repository -> **Settings -> Secrets and variables -> Actions -> New repository secret**.
2. Add:
   - `BACKEND_URL` = your Hugging Face Space URL (no trailing slash)
   - `CRON_SECRET` = the exact same `CRON_SECRET` value you set on Hugging Face Spaces
3. Go to **Actions -> UrbanCool Alerts Cron -> Run workflow** to verify a green run.

## 4. Update Backend CORS Origin
1. Go back to your Hugging Face Space **Settings -> Variables and secrets**.
2. Update `FRONTEND_ORIGIN` to your Vercel URL (or comma-separated `https://urbancool-ai.vercel.app,http://localhost:5173`).
3. Restart the Space if it doesn't restart automatically, then test the live Vercel URL on your phone.

## 5. Deploy Firestore Security Rules
In Firebase Console -> **Firestore Database -> Rules**, paste the contents of `firestore.rules` (which denies all client reads/writes) and click **Publish**.
