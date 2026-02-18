# Deepfake Analysis App (Frontend + Backend)

Camera-first deepfake analysis app with a connected backend API.

## One command run (recommended)

```bash
python3 backend/server.py
```

Then open `http://localhost:8000`.

This single command serves:
- Frontend (`index.html`, `app.js`, `styles.css`)
- Backend API (`/api/health`, `/api/analyze`)

## Docker one-command alternative

```bash
docker compose up --build
```

Then open `http://localhost:8000`.

## API endpoints

- `GET /api/health`
- `POST /api/analyze` (also accepts trailing slash)
  - body example:
    ```json
    {
      "risk": "High",
      "mode": "Forensic",
      "media": "live-camera-priority"
    }
    ```
