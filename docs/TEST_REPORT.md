# Test report

Verification used Python 3.12.3, Node.js 22.23.2, PostgreSQL 16.16, and Playwright Chromium. The production frontend was served through Vite Preview and proxied to the running FastAPI service. Test accounts, resume content and application entries were synthetic.

| Check | Observed result |
| --- | --- |
| Pytest with PostgreSQL | 14 passed |
| Vitest | 2 passed |
| Playwright against the production frontend and PostgreSQL | 2 passed |
| Ruff, ESLint and TypeScript | Passed |
| Vite production bundle | Passed |
| npm clean install and npm audit | Installed from the lockfile. No known vulnerabilities reported |
| pip dependency check and pip-audit | No broken requirements and no known vulnerabilities reported for resolved PyPI packages. The audit tool skipped the optional CPU-specific PyTorch wheel because it could not map that wheel to PyPI |
| PostgreSQL migrations | Upgraded from an empty database, downgraded to base, upgraded again, and passed `alembic check` |
| Seed repeatability | Two runs on the verification database retained 228 skills, 74 aliases, 16 roles, 64 sample jobs, 112 interview questions, 56 learning resources and 20 quiz questions |
| Persistence | An application remained in Interview and accessible to its owner after both PostgreSQL and Uvicorn restarted |
| Required mode without an AI key | Full browser journey passed with TF-IDF fallback |
| Optional local model | Actual offline MiniLM inference returned 0.9029 for two closely related Python sentences and 0.0221 for the Python sentence paired with an unrelated sentence |
| Learning references | All unique official resource URLs passed HTTP checks after replacing a reference that returned 403 |
| Compose configuration | `docker compose config --quiet` passed. The local Docker daemon was inaccessible to this account, so runtime verification used PostgreSQL and the app processes directly |

Pytest validates account registration and login, duplicate accounts, incorrect passwords, JWT expiry, refresh rotation and reuse revocation, single-use development recovery, cross-user access, PDF/DOCX extraction, corrupted files, exact taxonomy behavior, known scoring results, gap reports, quiz grading, roadmap regeneration, rubric feedback, application CRUD, resume PDF content, admin operations and readiness persistence.

The browser student scenario covers account creation and profile, DOCX upload and correction, career discovery, custom job matching, manual assessment and knowledge quiz, report download, roadmap completion across reload, written interviews, resume draft and PDF export, application board movement, readiness and mobile navigation. The admin scenario creates and deletes a skill, then checks the audit log. These checks sample the interface across its principal flows.

## Screenshots

Captured from the running production build with the database populated by the browser scenarios.

- [Overview desktop](screenshots/overview.png) and [overview mobile](screenshots/overview-mobile.png)
- [Resume analysis](screenshots/resume-analysis.png) and [job match breakdown](screenshots/job-match.png)
- [Skill gaps](screenshots/skill-gaps.png) and [learning roadmap](screenshots/roadmap.png)
- [Interview feedback](screenshots/interview-report.png), [application board](screenshots/application-board.png), and [administration](screenshots/administration.png)

## Reproduce

Use the README setup, including a dedicated PostgreSQL test database. To capture images again, run the browser command from `frontend/` with `SKILLBRIDGE_SCREENSHOTS=../docs/screenshots`.

Two upstream Zod pure-annotation warnings appeared in Vite's successful build. The CI workflow repeats lint, type checks, both test suites, the migration checks, production build and the Chromium scenarios.
