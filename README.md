# TerrainTel

TerrainTel is an academic geospatial review prototype. Select or search for a location, retrieve a small satellite/aerial image, measure basic RGB and edge signals, and generate a structured review report.

The intelligence engine is rule-based. Its review priority and visual cues are for demonstration and analyst review only; they are not validated risk assessments, object detection, or operational recommendations.

## Run locally

Requirements: Python 3.10+ and Node.js 22.12+.

### Windows quick start

Double-click [`start_terraintel.bat`](start_terraintel.bat). On the first run it creates the backend virtual environment and installs missing backend/frontend packages, starts both services, and opens the app at `http://127.0.0.1:5173/`. Keep the two service windows open while using TerrainTel; press `Ctrl+C` in each one to stop the services.

### 1. Start the API

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Start the frontend in another terminal

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. Search for a place, enter coordinates, or click the map. Set the area radius and choose **Analyze area** to retrieve imagery and generate a report. The API docs are at `http://127.0.0.1:8000/docs`.

## Imagery and configuration

When Sentinel Hub credentials are configured, the satellite service requests Sentinel-2 L2A imagery over a configurable recent time window with a maximum cloud filter. Without credentials, the service uses Esri World Imagery and labels it as a fallback; the fallback is not Sentinel-2 and its capture date is not exposed by the provider endpoint.

Set these optional environment variables before starting the API:

```powershell
$env:SENTINEL_HUB_CLIENT_ID="your-client-id"
$env:SENTINEL_HUB_CLIENT_SECRET="your-client-secret"
$env:SENTINEL_DAYS_BACK="90"
$env:SENTINEL_MAX_CLOUD_PERCENT="70"
```

Reverse geocoding and address search use OpenStreetMap Nominatim. The service throttles outbound Nominatim requests. Map tiles, new imagery, place search, and fresh analysis need an internet connection.

## What the analysis does

- Mean brightness and image contrast
- OpenCV Canny edge density and directional edge alignment (NumPy fallback)
- Green and blue color shares, explicitly labeled as uncalibrated RGB proxies
- Basic surface-pattern cues and a rule-based review priority
- Image-signal quality estimate (not confidence in conclusions)
- Observations, recommendation, method note, and limitations in a JSON report

The last report and its preview are saved in browser storage. The production frontend also caches its app shell for offline access. Map tiles and new data are not available offline. The backend does not store imagery or reports.

## API

| Route | Purpose |
|---|---|
| `GET /api/health` | Service status |
| `GET /api/geocode?lat=…&lon=…` | Reverse geocode coordinates |
| `GET /api/geocode/search?q=…` | Search for place names |
| `GET /api/analyze?lat=…&lon=…&radius_m=…` | Retrieve imagery, calculate metrics, and generate the report |

## Project layout

```text
backend/
  app/api/routes.py                 HTTP endpoints
  app/core/config.py                Environment-backed settings
  app/models/schemas.py             API and report data models
  app/services/satellite.py         Sentinel Hub and Esri image retrieval
  app/services/geocoding.py         Nominatim search and reverse geocoding
  app/services/image_analysis.py    Pixel metrics and pattern cues
  app/services/intelligence.py      Rule-based report generation
frontend/
  src/components/                   Map, location, imagery, and report UI
  src/hooks/useTerrainAnalysis.js   Analysis state and offline report cache
  src/services/api.js              API calls and report export
  public/sw.js                     Offline app shell cache
data/
  images/ raw/ processed/           Reserved for future local datasets
```

## Current limits and next steps

This proof of concept has no SAR support, object-detection model, elevation-derived terrain analysis, multi-date comparison, or offline map tiles. Green/blue shares are color ratios, not spectral indices. Future work can add validated terrain layers, SAR, multi-sensor time series, and explainable models.

## Author and copyright

Gauri Dharankar · Def-Space Summer Internship project · © 2026. See [LICENSE](LICENSE).
