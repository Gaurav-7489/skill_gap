# REST API

All routes start with `/api`. Open [Swagger locally](http://localhost:8000/api/docs) for the interactive schema and `/api/openapi.json` for the machine-readable contract.

| Group | Main operations |
| --- | --- |
| `/health` | GET database connectivity |
| `/auth` | POST register, login, refresh, logout, forgot, reset and change-password. GET current account |
| `/profile` | GET and PUT profile, GET/PUT/DELETE avatar, GET/POST/PUT/DELETE projects |
| `/dashboard` | GET onboarding steps, recent activity and current preparation |
| `/resumes` | GET list/detail/source, POST multipart file, PUT corrections, DELETE source, manage drafts and export resume PDFs under `/builder` |
| `/careers` | GET ranked roles and role gaps, POST report snapshot, GET report PDF |
| `/jobs` | GET filtered catalogue and job detail, POST catalogue or custom match, GET saved analyses, PUT/DELETE saved listings |
| `/skills` | GET taxonomy and personal skills, PUT/DELETE assessments, GET practice questions and POST quiz answers |
| `/roadmaps` | GET plans, POST generate or regenerate, PATCH task completion |
| `/interviews` | GET sessions and reports, POST new session, PUT a written answer |
| `/applications` | GET applications, saved jobs, counts and history. POST, PUT, PATCH status and DELETE |
| `/analytics` | GET target readiness and daily history |
| `/resources` | GET resources, optionally filtered by skill |
| `/notifications` | GET inbox, PATCH read state and POST catalogue reports |
| `/admin` | GET totals, users, reports and logs. PATCH account or report state. GET/POST/PUT/DELETE catalogue entries |

Use `Authorization: Bearer ACCESS_TOKEN` after registration or login. The browser stores the refresh token in an HTTP-only cookie and reattempts one expired-access request after refreshing. The API responds with `{"detail": "..."}` for errors and adds field-specific `errors` for Pydantic validation. Missing or unowned private resources return 404, students calling admin routes receive 403, and sensitive endpoint limits return 429.

The catalogue supports `search`, `level`, `location`, `role_id`, `saved_only`, `sort`, `page` and `limit` on `GET /api/jobs`. POST a match with `{"resume_id": null}` to use the latest resume and profile skills. Set `resume_id` to select an owned source. The custom-match body also requires `title` and `description`. A `Preferred:` heading identifies optional skills.
