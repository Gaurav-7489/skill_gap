# SkillBridge AI implementation plan

The existing checkout starts at commit `8155b32` on `main`. Build on `feat/skillbridge-platform` in this repository. Use a React SPA, a modular FastAPI REST API and PostgreSQL. Store private source documents, analysis and progress with user ownership. Keep text-based analysis local and make Sentence Transformers an optional enhancement.

| Phase | Implementation | Exit check |
| --- | --- | --- |
| 0 | Inspect Git, runtime, database access and authorization | Confirm origin, branch, tools and checklist |
| 1 | Environment, schema, Alembic, Compose, health, UI shell | Migrate and connect to a real database |
| 2 | Sessions, password reset, roles, student profile | Auth, token rotation and ownership tests |
| 3 | PDF and DOCX parsing, skills, matching and gaps | Synthetic documents and known scoring examples |
| 4 | Role and job catalogue, matching, gaps and roadmap | Seed counts and persisted learning progress |
| 5 | Interviews, resume drafts and PDF, tracker and projects | Integration tests for each workflow |
| 6 | Dashboard, readiness history, notifications and admin | Verify computed data and backend admin checks |
| 7 | Loading, empty and error states, responsive and keyboard QA | Inspect live desktop and mobile views |
| 8 | Unit, integration, browser, lint and builds | Record output and fix failures |
| 9 | Deployment, documentation, screenshots and PR | Verify clean setup, push and open PR if authorized |

## Acceptance traceability

- [ ] A and security. Register, sign in, rotate and revoke sessions, enforce roles and ownership, and persist profile.
- [ ] B, K. Source dashboard and readiness history from actual assessments and progress.
- [ ] C. Upload both formats, extract and preview actual content, correct skills, delete private files.
- [ ] D, E. Load 50+ sample jobs from PostgreSQL, search and analyze catalogue or custom descriptions with component scores.
- [ ] F, G. Assess skills, generate reports and weekly plans, preserve and reload completed tasks.
- [ ] H. Seed 100+ questions and persist rubric feedback and interview history.
- [ ] I. Provide evidence-based suggestions, editable drafts and a working PDF export.
- [ ] J. Save jobs, manage applications, persist board changes, show status analytics.
- [ ] L. Restrict admin tools and audit changes to the catalogue and users.
- [ ] Verify PostgreSQL migrations and restart persistence, offline core, frontend controls and mobile views.
- [ ] Run tests and production build, verify setup, document limitations and capture screenshots.
- [ ] Push the verified branch and open a PR into main.
