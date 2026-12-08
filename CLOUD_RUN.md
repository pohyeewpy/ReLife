# Deploying ReLife to Google Cloud Run

This repository is configured to build and serve the **ReLife** Expo Web app (`ReLife/`) alongside a secure Express API proxy (`ReLife/server.js`) so public visitors can experience the full app without exposing your Gemini API key in browser JavaScript.

## How It Works

1. **Docker Build (`Dockerfile` / `ReLife/Dockerfile`)**:
   - **Builder stage**: Installs dependencies in `ReLife/` and runs `npx expo export --platform web` to generate the static web bundle in `dist/`.
   - **Runner stage**: Installs production Node dependencies and starts `node server.js` on `0.0.0.0:$PORT` (default `8080`).
2. **Express Server (`ReLife/server.js`)**:
   - Serves the exported Expo Web app and SPA routes (`/` , `/needs`, `/give`, `/ai-call`, `/request-item`, `/auth`).
   - Exposes `GET /healthz` and `GET /api/health` for health checks.
   - Proxies `POST /api/analyse-photo` and `POST /api/analyse-live` to the Gemini Interactions API using the server-side `GEMINI_API_KEY` environment variable.
   - If `GEMINI_API_KEY` is not set yet, the app still loads and the AI Video Call screen falls back gracefully to **Demo AI Reply** mode.
3. **Visitor Data**:
   - Each visitor's listings, requests, and demo accounts are stored in their browser (`localStorage` via `AsyncStorage`), so visitors can try the full workflow independently without overwriting each other's demo data.

## Deploy to Cloud Run (One Command via Cloud Build)

You do **not** need Docker or Node.js installed locally if you deploy from source—Google Cloud Build builds the container in the cloud.

### 1. Install and initialize Google Cloud CLI (if not installed)

- Install `gcloud`: https://cloud.google.com/sdk/docs/install
- Authenticate and select your project:

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
```

### 2. Deploy from the repo root (or `./ReLife`)

```bash
cd /Users/siangyee/Documents/GitHub/ReLife

gcloud run deploy relife \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

- `--allow-unauthenticated` makes the Cloud Run URL publicly accessible so anyone can open and experience ReLife.
- To deploy without a Gemini key first (Demo AI mode works automatically), omit `--set-env-vars ...`, and add it later via:

```bash
gcloud run services update relife \
  --region asia-southeast1 \
  --set-env-vars GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

### 3. Verify the Deployed Service

Once deployment finishes, `gcloud` prints a `Service URL` like `https://relife-xxxxx-as.a.run.app`.
- Open the URL in any browser to use ReLife.
- Check `https://YOUR_SERVICE_URL/api/health` to confirm `{"ok":true,"aiConfigured":true}`.

## Local Verification (Optional, requires Node.js 22+)

```bash
cd ReLife
npm ci
npm run build:web
GEMINI_API_KEY=YOUR_GEMINI_API_KEY npm run serve
```

Then open `http://localhost:8080`.
