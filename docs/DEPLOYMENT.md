# Deployment

## Backend on Render

1. Create or connect a managed PostgreSQL database. Use its connection URL in `DATABASE_URL` and retain any SSL parameters required by the provider.
2. Create a Render Docker web service from this repository or use the included Blueprint. Select the repository root as build context and `backend/Dockerfile` as the Dockerfile.
3. Configure the production variables from the table below. Set the planned HTTPS frontend origin in `CORS_ORIGINS`.
4. Start the service. The container applies Alembic migrations, applies the versioned catalogue seed, and starts Uvicorn on the assigned `PORT`. Verify `/api/health` and `/api/docs`.

Use a single migration runner when upgrading a multi-instance deployment. The included container command targets a single API service for the student project. [Render Docker documentation](https://render.com/docs/docker)

## Frontend on Vercel

Set the project root to `frontend`. Use Node.js 22, the Vite preset and the included SPA configuration. Pick one API connection method.

- For a same-origin browser session, run `python scripts/configure_vercel.py https://your-api-host.example` from the project root. Deploy the generated frontend configuration with the Vercel CLI or commit the configured rewrite on the branch used for deployment. Keep `VITE_API_URL=/api`. The external rewrite forwards API requests to Render and avoids depending on third-party cookies. Set the public frontend origin in the backend's `CORS_ORIGINS`. [Vercel external rewrites](https://vercel.com/docs/routing/rewrites)
- With a direct call to the backend, set `VITE_API_URL=https://your-api-host.example/api` and allow the frontend origin. For best browser compatibility, use frontend and API hostnames on the same site. Cross-site cookies require `COOKIE_SAMESITE=none`, HTTPS, and a browser that allows those cookies.

Verify that the frontend can sign in, reload the session, upload a synthetic resume and request `/api/health`. Use a test database before adding personal documents.

## Environment variables

| Variable | Typical local value | Production |
| --- | --- | --- |
| `APP_ENV` | `development` | `production` |
| `DATABASE_URL` | See `.env.example` | Managed PostgreSQL connection string |
| `JWT_SECRET` | Development example key | Private random secret, at least 32 characters |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-delimited HTTPS frontend origins |
| `COOKIE_SECURE` | `false` | `true` |
| `COOKIE_SAMESITE` | `lax` | `lax` with same-origin rewrite, `none` for direct cross-site cookies |
| `ACCESS_MINUTES`, `REFRESH_DAYS` | `15`, `14` | Set within server validation limits |
| `UPLOAD_MAX_BYTES` | `5242880` | Adjust to available memory and proxy limits |
| `MATCH_WEIGHTS` | `50,25,15,10` | Four weights totaling 100 |
| `SEMANTIC_MODEL_PATH` | Empty | Optional local model directory |
| `SEED_DEMO_ACCOUNTS` | `true` for demos | `false` |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Empty | Set to create the initial admin and remove after bootstrap |
| `VITE_API_URL` | `/api` | `/api` with a rewrite, or absolute backend API URL |
| `SKILLBRIDGE_API_PROXY` | `http://127.0.0.1:8000` | Vite development and preview process only |

Generate a production secret with `python -c 'import secrets; print(secrets.token_urlsafe(48))'`. Bootstrap creates a new account and preserves an existing account with the same email.

## Account recovery and private data

Development exposes a short-lived single-use reset token only from the local reset flow. Production recovery uses a trusted operator shell after the administrator verifies the person's identity. From `backend/`, run `python -m app.reset_password user@example.com`. The CLI prompts for the new password and revokes all existing sessions. Email delivery is outside the current deployment configuration.

Uploaded files are stored as private PostgreSQL binary data. Apply database backups, retention and transport security on the host. The app hides private files behind ownership checks and avoids rendering uploaded documents as active browser content.
