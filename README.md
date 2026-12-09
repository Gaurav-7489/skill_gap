# SkillBridge AI

SkillBridge AI helps students and job seekers turn resume evidence into a target career, an explainable job comparison, a weekly learning plan, interview practice and an application tracker. The catalogue includes 16 career roles, 64 clearly labeled sample listings and 112 rubric-based interview questions.

## Start locally with Docker Compose

Install Docker with Compose, then run this from the repository root.

```bash
docker compose up --build
```

Compose starts PostgreSQL, applies Alembic migrations, seeds the catalogue and serves the app. PostgreSQL data lives in the `postgres_data` volume. Stop the services with `docker compose down`.

| Service | URL |
| --- | --- |
| App | http://localhost:5173 |
| REST API and Swagger | http://localhost:8000/api/docs |
| Health check | http://localhost:8000/api/health |

## Manual setup

Use Python 3.11 or 3.12, Node.js 22.12+ and a running PostgreSQL server. Create a database owned by an application role. One local setup is shown below. Pick a private password for a shared environment and keep the credentials in the local environment file.

```bash
psql postgres
```

```sql
CREATE ROLE skillbridge WITH LOGIN PASSWORD 'skillbridge';
CREATE DATABASE skillbridge OWNER skillbridge;
CREATE DATABASE skillbridge_test OWNER skillbridge;
```

```bash
cp .env.example .env
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/pip install -r backend/requirements-dev.txt
cd backend
../.venv/bin/alembic upgrade head
../.venv/bin/python -m app.seed
../.venv/bin/uvicorn app.main:app --reload --port 8000
```

In a second terminal, start the frontend.

```bash
cd frontend
npm ci
npm run dev
```

On Windows, use the equivalent executable paths under `.venv\Scripts\`. If a port is occupied, set `SKILLBRIDGE_API_PROXY` for the Vite server and add the actual frontend origin to `CORS_ORIGINS`.

## Local demo accounts

The examples below are available with `SEED_DEMO_ACCOUNTS=true` in development. Generate synthetic resume files with `.venv/bin/python scripts/create_demo_resumes.py` from the repository root.

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@example.com` | `SkillBridgeStudent2026!` |
| Administrator | `admin@example.com` | `SkillBridgeAdmin2026!` |

## Optional semantic model

The default TF-IDF configuration runs offline. To enable embeddings, install the optional dependencies and download the model once.

```bash
.venv/bin/pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install -r backend/requirements-semantic.txt
.venv/bin/python scripts/download_semantic_model.py
```

Copy the printed absolute directory into `SEMANTIC_MODEL_PATH` in `.env` and restart the API. An unavailable model triggers the TF-IDF fallback. External learning links require internet access when opened.

## Checks

```bash
cd backend
../.venv/bin/ruff check .
TEST_DATABASE_URL=postgresql+psycopg://skillbridge:skillbridge@localhost:5432/skillbridge_test ../.venv/bin/pytest -q
cd ../frontend
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Run the browser tests with the app online, development data seeded and the synthetic resumes generated. Set `SKILLBRIDGE_WEB_URL` to test a different app origin.

## Project layout

| Directory | Contents |
| --- | --- |
| `frontend/` | React workspace, admin screens, Vitest and Playwright |
| `backend/` | FastAPI, database models, migrations, services, ML and Pytest |
| `datasets/` | Source skill aliases, roles, prerequisites and learning resources |
| `scripts/` | Demo document generation, optional model setup and Vercel rewrite setup |
| `docs/` | Plans, academic report, diagrams, demo script, test results and screenshots |

See the [demonstration guide](docs/DEMO_GUIDE.md), [project report](docs/PROJECT_REPORT.md), [test report](docs/TEST_REPORT.md), [deployment instructions and environment variables](docs/DEPLOYMENT.md) and [progress checklist](docs/PROGRESS.md).
