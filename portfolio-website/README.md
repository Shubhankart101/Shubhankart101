# Shubhankar Thapliyal | Portfolio

A responsive React portfolio backed by a Django REST API. Project content is stored in SQLite and editable through Django admin; contact submissions are validated and saved for follow-up.

**Live site:** https://mango-grass-0add8fa00.8.azurestaticapps.net (Azure Static Web Apps)

## Interactive retro desk

On WebGL-capable desktops the whole site is a 3D late-80s New York office cubicle (three.js / React Three Fiber, in `frontend/src/explore/`), inspired by [c-na.dev](https://www.c-na.dev/). Everything is explored on the desk: hover a prop to see what it is, click to fly in, and press Esc to step back.

- **Macintosh** (System 7): About, Projects, Approach, GitHub, Career, Credentials, Music, Mail, Resume and a terminal.
- **Floppy rack**: one disk per featured repository from the profile README; inserting a disk opens it on the Mac.
- **Radio**: Spotify playlist player with an LCD and physical keys. Full tracks need the visitor to be logged in to Spotify; otherwise Spotify plays 30-second previews.
- **Rolodex, desk phone, shelf binders, posters and a game console** (Snake and Brick Deploy).

Before the desk, a "Soviet Windows" log-on screen plays: Power on → boot screen while Kalinka plays → click **Guest** → welcome screen while the anthem plays → desk. Both screens can be skipped. The recordings live in `frontend/public/audio/`.

Add `?classic` to the URL (or use a device without WebGL) for the plain scrolling page.

The root [GitHub profile README](../README.md) is a static fallback for projects, work history, contact details, and resume links. The [GitHub Pages backup](https://shubhankart101.github.io/Shubhankart101/) shares its featured project catalog with the React app and offers searchable projects and collapsible experience. App and server error screens link to both.

## Requirements


## Run locally

### Django API

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py createsuperuser
python manage.py runserver
```

The API is available at `http://127.0.0.1:8000/api/`. Open the [Swagger UI](http://127.0.0.1:8000/api/docs/) to exercise endpoints, use [ReDoc](http://127.0.0.1:8000/api/redoc/) for the reference, or fetch the [OpenAPI schema](http://127.0.0.1:8000/api/schema/). Django admin is at `http://127.0.0.1:8000/admin/`.

## GitHub Pages backup

The static, searchable backup is deployed by `.github/workflows/deploy-portfolio-pages.yml` to `https://shubhankart101.github.io/Shubhankart101/`. Enable it once in the repository's **Settings → Pages → Build and deployment → Source → GitHub Actions**, then rerun the `Deploy static portfolio backup` workflow. The root profile [README](../README.md) remains available even before Pages is enabled.

## Azure Static Web Apps (Terraform)

The production site runs on an Azure Static Web App (Free tier) in resource group `rg-portfolio-desk` (East Asia), defined in Terraform under [`infra/`](../infra). The Spotify Netlify Function is reused as an Azure Function in `frontend/api/` (its shared code is copied in by `npm run build` there), and `frontend/public/staticwebapp.config.json` rewrites `/spotify.svg` to it and falls back to `index.html` for client-side routes.

Provision the infrastructure and deploy from the repository root (requires the Azure CLI logged in, Terraform and Node.js):

```powershell
az login
az account set --subscription 1a264b52-6e39-4f81-a653-fbf2b8e98b10
.\infra\deploy.ps1            # terraform apply, then test, build and upload the site
.\infra\deploy.ps1 -SkipInfra # upload the site only
```

Pushes to `main` that touch `portfolio-website/frontend/` are deployed by `.github/workflows/deploy-azure-static-web-app.yml`. It needs the repository secret `AZURE_STATIC_WEB_APPS_API_TOKEN`, which comes from `terraform -chdir=infra output -raw deployment_token`.

For the live Spotify card, set `TF_VAR_spotify_client_id`, `TF_VAR_spotify_client_secret` and `TF_VAR_spotify_refresh_token` before every `terraform apply`; an apply without them removes the settings, and the site falls back to the static `spotify.json` snapshot. Terraform state is kept locally in `infra/` (git-ignored), so back it up or move it to a remote backend.

## Netlify

The repository-root `netlify.toml` configures Netlify to build and publish the React frontend, with a fallback for client-side routes. Connect this repository to Netlify; its build settings are read from that file.

Netlify hosts the static frontend only. Without a separate Django deployment, the site still shows its shared project catalog, bundled resume, and direct email contact. To enable the database-backed project list, contact form, and API resume endpoint, deploy Django separately and set the Netlify build environment variable `VITE_API_BASE_URL` to the backend API root, including `/api/`, for example `https://your-api-host.example/api/`. This URL is public and is compiled into the frontend; do not put secrets in `VITE_` variables.

On the Django backend, set `DJANGO_CORS_ALLOWED_ORIGINS` to the exact Netlify site origin and any custom domain, comma-separated, for example `https://your-site.netlify.app,https://portfolio.example.com`. Configure `DJANGO_ALLOWED_HOSTS` for the Django backend's own hostname.

### Spotify README Card (`/spotify.svg`)

The Netlify Function at `portfolio-website/frontend/netlify/functions/spotify.mjs` serves a live SVG card at `https://your-site.netlify.app/spotify.svg` displaying your current playback (or **"Not listening right now"** + last played track when idle) alongside your featured top tracks.

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) (Web API, redirect URI `http://127.0.0.1:8888/callback`).
2. Generate a refresh token locally from the repository root:
   ```powershell
   python scripts/spotify_auth.py --client-id YOUR_CLIENT_ID --client-secret YOUR_CLIENT_SECRET
   ```
3. Add `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` in **Netlify → Site configuration → Environment variables** and redeploy.

Query options: `?mode=combined|now|top`, `?range=short_term|medium_term|long_term`, and `?limit=1..5`.

### React website

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

## Tests

```powershell
cd backend
python manage.py test
python manage.py spectacular --validate
cd ..\frontend
npm test
npm run lint
npm run build
```

## Production notes

Set `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, `DJANGO_ALLOWED_HOSTS`, and `DJANGO_CORS_ALLOWED_ORIGINS` for the deployment. The API throttles anonymous contact submissions; configure email delivery and retention before using the contact inbox in production. The resume endpoint reads the repository-level `RESUME.pdf`.