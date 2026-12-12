# TerrainTel

An academic geospatial intelligence prototype built with React, Vite, FastAPI, OpenStreetMap, OpenCV, and NumPy.

TerrainTel lets a user search for or select a map location, retrieve imagery, calculate basic image metrics, and view or export a screening report.

## Features

- Interactive OpenStreetMap selection
- Place search and reverse geocoding with Nominatim
- Esri World Imagery fallback
- Image brightness, edge density, and RGB color-share measurements
- Rule-based review priority and observations
- JSON report export

## Run locally

Requirements: Node.js and Python 3.12 or newer.

### Backend

From the project root, open a terminal and run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001