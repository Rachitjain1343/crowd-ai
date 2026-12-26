# Crowd AI

A local, experimental crowd monitoring dashboard for human operators.

At a railway station, temple entrance, festival or rally in India, an overall headcount can hide a queue forming at one gate. Crowd AI highlights changes in individual parts of a camera view so staff can check the scene and coordinate a response. It has no validated ability to predict or prevent stampedes.

## Working MVP

- Start with clearly marked synthetic data, switch to a webcam or select a local video in **Configure**.
- See YOLOv8 person boxes and short-lived ByteTrack IDs on processed frames.
- Adjust the grid, count thresholds, surge size and persistence time.
- Inspect the heatmap, total count, critical zone count and interactive 120-sample trend.
- Review timestamped alerts and suggested checks by input mode. Enable the speaker for audible alerts.

## Architecture

```mermaid
flowchart LR
    A[Webcam or video file] --> B[React and Tailwind dashboard]
    B -->|JPEG via WebSocket| C[Python FastAPI and OpenCV]
    C --> D[YOLOv8 and ByteTrack]
    D --> E[Zone counts and rules]
    S[Synthetic boxes] --> E
    E -->|JSON via WebSocket| B
    E -->|New events| F[(SQLite)]
    F -->|REST history| B
```

## Run with Docker

Install Docker with Compose. From a terminal run

```sh
git clone https://github.com/Rachitjain1343/crowd-ai.git
cd crowd-ai
docker compose up --build
```

Open [the dashboard](http://localhost:5173). Simulation needs no model or camera. The first webcam or file session downloads yolov8n.pt from Ultralytics. For offline inference after building, put trusted weights in models/yolov8n.pt and set MODEL_PATH=/models/yolov8n.pt in a root .env file. Restart with docker compose up -d. Stop with docker compose down. The history volume persists.

## Run locally without Docker

Use Python 3.13 and Node 24. In PowerShell from the repository root

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
Set-Location backend
..\.venv\Scripts\python -m pytest -q
..\.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

In another terminal from the repository root

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```

On macOS/Linux use python3.13, .venv/bin/python and npm with the corresponding relative paths. Use localhost for camera permission. Select a browser-supported video file for recorded playback. File audio stays muted.

Optional end-to-end check with both services running and Microsoft Edge installed, from the root

```powershell
.\.venv\Scripts\python -m pip install playwright
.\.venv\Scripts\python backend/tests/browser_smoke.py
```

This uses a temporary sample clip and virtual camera. Test alerts may appear in history.

## API

[OpenAPI documentation](http://localhost:8000/docs) covers HTTP routes.

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/health | Process status, independent of model readiness |
| GET | /api/alerts?mode=simulation | Latest 50 events for simulation, webcam or file |
| WebSocket | /ws | Per-connection monitoring session |

Send one JSON text message on connection

```json
{"mode":"simulation","rows":2,"cols":3,"thresholds":[5,9,14],"surge":7,"duration":10}
```

Send an empty binary message per simulation tick or one JPEG per webcam/file frame. Wait for a reply before sending again. Replies contain UTC time, mode, normalized boxes [left, top, right, bottom, track ID], total, counts, levels (0 through 3) and new alerts. Reconnect to change settings.

## Interpretation and safety

The default demonstration bands are green 0–4, yellow 5–8, orange 9–13 and red 14+ people per cell. A rise of 7 within 5 seconds, entry into red or 10 seconds continuously orange/red triggers a warning. Persistent occupancy alone cannot establish a bottleneck.

Counts describe image cells. They do not measure people per square metre. Before any field evaluation, map the floor using measured reference points, check perspective and occlusions, mask irrelevant areas, verify zone capacities and compare manual counts in representative lighting and crowd conditions. Repeat calibration after camera movement. Dense groups can hide people. Tracks can switch or disappear. Delays and skipped frames can conceal changes. Always verify locally and follow venue procedures under human supervision.

No face recognition or identity matching. Frames travel to the backend for processing in memory. Only alert metadata is persisted by the app. Use authorized footage. Keep this unauthenticated development stack on a trusted local machine. Review access, encryption, retention and applicable model licensing before broader use.

## Next steps

See [implementation details](docs/architecture.md) and the [roadmap](docs/roadmap.md) for calibration, validation, multi-camera and deployment work.
