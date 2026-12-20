# IMap Management

System for reporting problems in SDU rooms. Every room has a QR code, so
students and teachers can scan it and report an issue without logging in.
Maintenance staff log in and work through the issues.

This is our exam project for DM 571 Software Engineering.

## Layout

- `backend/` is the REST API, Django + django-ninja and PostgreSQL. The full
  API docs are in [backend/README.md](backend/README.md).
- `frontend/` is the web app, React + TypeScript with Vite.

Both used to be their own repos. They were merged in here with the history
kept, so `git log --follow` on a file still shows its old commits. The old
pull requests and issues are still in the old repos:

- Backend: https://github.com/mk4x/imap-management-backend
- Frontend: https://github.com/MarcusKOlsen/imap-management-frontend
- Map engine: https://github.com/mithe24/imap

## Running it

Start the backend first, then the frontend.

### Backend

Needs Docker.

```bash
cd backend
cp .env.example .env
docker compose up --build
docker compose exec api python manage.py createsuperuser
```

The API runs on http://localhost:8000 and the docs are at
http://localhost:8000/api/v1/docs. See [backend/README.md](backend/README.md)
for running it without Docker.

### Frontend

Needs Node.

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 for the public map, or http://localhost:5173/login
to log in as staff with the superuser from before.

## CI

`.github/workflows/backend.yml` and `.github/workflows/frontend.yml` run on
every pull request to `main`. The backend one runs ruff, ty, the Django checks
and pytest, and the frontend one runs prettier, eslint, tsc and the build.

The map engine package (`@mithe24/map-engine` 1.1.0) is in
`frontend/vendor/`, so `npm install` needs no token.
