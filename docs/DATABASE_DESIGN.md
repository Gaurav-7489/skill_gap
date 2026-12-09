# Database design

SQLAlchemy maps integer primary keys, indexed foreign keys and UTC timestamps. Unique constraints prevent duplicate account emails, skill aliases, role-skill entries, job-skill entries, saved items and user-role roadmaps. Foreign keys cascade owned children and clear historical catalogue references where the parent can be deleted. Uploaded bytes use PostgreSQL binary storage. JSON stores snapshots and rubric explanations with stable API shapes.

```mermaid
erDiagram
    USERS ||--|| STUDENT_PROFILES : owns
    USERS ||--o{ REFRESH_TOKENS : authenticates
    USERS ||--o{ PASSWORD_RESET_TOKENS : recovers
    CAREER_ROLES o|--o{ STUDENT_PROFILES : targets
    USERS ||--o{ RESUMES : uploads
    RESUMES ||--o{ EXTRACTED_SKILLS : contains
    SKILLS ||--o{ EXTRACTED_SKILLS : identifies
    SKILLS ||--o{ SKILL_ALIASES : names
    SKILLS ||--o{ SKILL_QUIZ_QUESTIONS : practices
    SKILLS ||--o{ SKILL_PREREQUISITES : requires
    USERS ||--o{ USER_SKILLS : assesses
    SKILLS ||--o{ USER_SKILLS : links
    CAREER_ROLES ||--o{ CAREER_ROLE_SKILLS : defines
    SKILLS ||--o{ CAREER_ROLE_SKILLS : links
    CAREER_ROLES o|--o{ JOBS : categorizes
    JOBS ||--o{ JOB_SKILLS : requests
    SKILLS ||--o{ JOB_SKILLS : links
    USERS ||--o{ JOB_MATCHES : saves
    JOBS o|--o{ JOB_MATCHES : compares
    RESUMES o|--o{ JOB_MATCHES : supports
    USERS ||--o{ SKILL_GAP_REPORTS : saves
    CAREER_ROLES ||--o{ SKILL_GAP_REPORTS : frames
    USERS ||--o{ LEARNING_ROADMAPS : follows
    CAREER_ROLES ||--o{ LEARNING_ROADMAPS : frames
    LEARNING_ROADMAPS ||--o{ ROADMAP_TASKS : contains
    SKILLS ||--o{ ROADMAP_TASKS : teaches
    SKILLS ||--o{ LEARNING_RESOURCES : references
    USERS ||--o{ MOCK_INTERVIEWS : practices
    CAREER_ROLES ||--o{ MOCK_INTERVIEWS : frames
    CAREER_ROLES ||--o{ INTERVIEW_QUESTIONS : defines
    MOCK_INTERVIEWS ||--o{ INTERVIEW_ANSWERS : contains
    INTERVIEW_QUESTIONS o|--o{ INTERVIEW_ANSWERS : snapshots
    MOCK_INTERVIEWS ||--o| INTERVIEW_RESULTS : produces
    USERS ||--o{ RESUME_DRAFTS : edits
    USERS ||--o{ JOB_APPLICATIONS : tracks
    JOBS o|--o{ JOB_APPLICATIONS : references
    JOB_APPLICATIONS ||--o{ APPLICATION_ACTIVITIES : records
    USERS ||--o{ SAVED_JOBS : bookmarks
    JOBS ||--o{ SAVED_JOBS : is_saved
    USERS ||--o{ PROJECTS : completes
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ READINESS_HISTORY : records
    USERS o|--o{ ADMIN_ACTIVITIES : performs
    USERS ||--o{ REPORTED_CONTENT : submits
```

`rate_limits` stores bounded request-window counters. `seed_stamps` records catalogue seed versions so restarts preserve administrator edits and deletions. PostgreSQL row locks serialize refresh rotation, roadmap generation, interview completion and account activation. The seed takes a transaction-level advisory lock.

Migrations `0001`, `0002` and `0003` create the base schema, seed stamp table and optional quiz questions. Use `alembic check` against a migrated developer database to detect unrecorded model changes.
