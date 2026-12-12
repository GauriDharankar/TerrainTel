# TerrainTel

**An interactive geospatial imagery review prototype**

TerrainTel is a web application for exploring a selected location, retrieving a satellite or aerial image, calculating basic visual metrics, and producing a concise, rule-based review report. It was developed as an academic proof of concept during the Def-Space Summer Internship.

> **Scope:** TerrainTel is a demonstration and analyst-review aid. Its visual metrics and review priority are heuristic; they are not validated risk assessments, object detection, or operational intelligence. The current imagery workflow uses Esri World Imagery, not Sentinel-2.

## Features

- Select an area by clicking an interactive map or searching for a place.
- Resolve coordinates to a readable place label with OpenStreetMap Nominatim.
- Retrieve an image around the selected coordinates from Esri World Imagery.
- Calculate image brightness, edge density, and basic color proportions with Python, OpenCV, and NumPy.
- Generate observations, a review priority, a measurement-quality estimate, and a recommendation using transparent rules.
- Inspect the image and report in the React interface.

## How it works

```text
React + Vite + Leaflet
        │  HTTP requests
        ▼
FastAPI API
   ├── Nominatim place search / reverse geocoding
   ├── Esri World Imagery retrieval
   └── OpenCV + NumPy image metrics
        │
        ▼
Rule-based report → map, imagery preview, and observations
```

## Technology

| Area | Tools |
|---|---|
| Frontend | React, Vite, JavaScript, CSS, Leaflet / React Leaflet |
| Backend | Python, FastAPI, Uvicorn, HTTPX |
| Image processing | OpenCV, NumPy, Pillow |
| Geospatial services | Esri World Imagery, OpenStreetMap Nominatim |

## Run locally on Windows

You need Python 3.12 or later and Node.js with npm.

### 1. Start the backend

Open a terminal at the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Keep this terminal open. Check the API at [http://127.0.0.1:8001/api/health](http://127.0.0.1:8001/api/health). Interactive API documentation is at [http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs).

### 2. Start the frontend

Open a second terminal at the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173).

## API overview

| Method and route | Purpose |
|---|---|
| `GET /api/health` | Check API availability |
| `GET /api/geocode/search?q=Nashik` | Search place names |
| `GET /api/geocode?lat=20.0&lon=73.8` | Reverse geocode coordinates |
| `GET /api/analyze?lat=20.0&lon=73.8&radius_m=900` | Retrieve imagery and generate an analysis report |

The imagery, map tiles, and Nominatim search require an internet connection. The prototype does not provide offline imagery downloads or offline map tiles. Imagery provider availability, coverage, and licensing terms apply.

## Analysis and limitations

The report is generated from simple image-level signals and rules. Color proportions are RGB image statistics, not calibrated spectral indices. Edge density and brightness do not identify objects or establish what is present at a site. The quality estimate describes the available image measurements; it is not a confidence probability that an interpretation is correct.

This version does not include SAR, elevation-derived terrain analysis, a trained object-detection model, multi-date change detection, or validated operational risk scoring. Review findings independently before using them for any real-world decision.

## Deployment

The frontend and backend are separate services. Before publishing, configure the frontend API base URL as a Vite environment variable and configure FastAPI CORS to allow the deployed frontend origin. Keep provider credentials, if added, in the backend host's secret environment settings; never put secrets in `VITE_*` variables.

One possible hosting setup is Vercel for the Vite frontend and Render for the FastAPI API:

- **Vercel frontend:** select this GitHub repository, set the root directory to `frontend`, build command to `npm run build`, and output directory to `dist`. Set `VITE_API_BASE_URL` to the deployed API base URL (for example, `https://your-api.onrender.com/api`).
- **Render backend:** create a Web Service from the same repository, set the root directory to `backend`, build command to `pip install -r requirements.txt`, and start command to `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Add the Vercel site's origin to the backend's allowed CORS origins.

The source must read those settings for deployment to work; dashboard settings alone cannot change hard-coded local API URLs or CORS rules. Free Render services may sleep when idle and take time to wake on the next request. See the [Render FastAPI guide](https://render.com/docs/deploy-fastapi), [Render free-service limits](https://render.com/docs/free), and [Vercel Vite guide](https://vercel.com/docs/frameworks/frontend/vite).

## Author

**Gauri Dharankar** · Def-Space Summer Internship project · © 2026
