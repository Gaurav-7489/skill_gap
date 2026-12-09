# Architecture

SkillBridge is a modular monolith. The browser renders a React workspace, FastAPI exposes the authenticated REST API, and PostgreSQL stores the catalogue, private files and user progress. Services separate document parsing, scoring and report rendering from request routing.

## System architecture

```mermaid
flowchart LR
    UI["React SPA · Axios · TanStack Query"] -->|HTTPS JSON and multipart| API["FastAPI REST API"]
    API --> AUTH["Auth and ownership"]
    API --> CAREER["Career and learning services"]
    API --> TOOLS["Interview, resume builder and tracker"]
    API --> ADMIN["Administration"]
    CAREER --> ML["Python NLP and scikit-learn"]
    ML -. optional .-> ST["Local Sentence Transformer"]
    AUTH --> PG[("PostgreSQL")]
    CAREER --> PG
    TOOLS --> PG
    ADMIN --> PG
    SEED["Alembic and versioned catalogue seed"] --> PG
```

## Context-level data flow

```mermaid
flowchart LR
    STU[Student] -->|Credentials, CV, assessments and progress| SYS((SkillBridge AI))
    SYS -->|Recommendations, plans, feedback and exports| STU
    ADM[Administrator] -->|Catalogue, report and account updates| SYS
    SYS -->|Platform counts and activity log| ADM
    ED[Learning publishers] -->|Official learning material| STU
    SYS -->|Curated resource links| STU
```

## Level 1 data flow

```mermaid
flowchart LR
    STUDENT[Student] --> P1((1 Account))
    P1 <--> D1[(Accounts and sessions)]
    STUDENT --> P2((2 Resume analysis))
    P2 <--> D2[(Private resume data)]
    STUDENT --> P3((3 Career analysis and roadmap))
    P3 --> STUDENT
    P3 <--> D3[(Career catalogue and assessments)]
    D2 --> P3
    STUDENT --> P4((4 Practice and application tools))
    P4 <--> D4[(Interview, draft and application records)]
    D3 --> P5((5 Readiness))
    D4 --> P5
    D2 --> P5
    P5 --> STUDENT
    ADMIN[Administrator] --> P6((6 Administration))
    P6 --> D1
    P6 --> D3
    P6 --> D5[(Reported content and audit logs)]
```

## Use cases

```mermaid
flowchart LR
    Student([Student])
    Admin([Administrator])
    subgraph SkillBridge
        Account([Manage profile and session])
        Resume([Analyze and correct resume])
        Match([Explore careers and match jobs])
        Prepare([Assess gaps and follow roadmap])
        Practice([Practice an interview])
        Export([Build and export resume])
        Tracker([Track applications])
        Analytics([Review readiness])
        Manage([Manage users and catalogue])
        Audit([Review reports and audit log])
    end
    Student --- Account & Resume & Match & Prepare & Practice & Export & Tracker & Analytics
    Admin --- Account & Manage & Audit
```

## Student activity

```mermaid
flowchart TD
    A([Start]) --> B[Register and sign in] --> C[Choose target career]
    C --> D[Upload PDF or DOCX] --> E[Review and correct extracted skills]
    E --> F[Compare jobs and assess skill gaps] --> G[Generate weekly roadmap]
    G --> H[Complete learning tasks]
    H --> I[Practice interview and review rubric]
    I --> J[Update draft, export PDF and track applications]
    J --> K[Review readiness]
    K -->|New evidence| E
```

## Service and domain classes

```mermaid
classDiagram
    class Taxonomy {
        +load(session)
        +find(text)
        +name(skill_id)
    }
    class Evidence {
        +known
        +proficiency
        +text
        +resume
    }
    class Resume {
        +source
        +text
        +analysis
        +completeness
    }
    class JobMatch {
        +overall
        +result
    }
    class LearningRoadmap {
        +role_id
        +weekly_hours
    }
    class RoadmapTask {
        +week
        +hours
        +completed
    }
    class MockInterview {
        +role_id
        +difficulty
        +finished_at
    }
    class InterviewAnswer {
        +question
        +answer
        +feedback
    }
    Evidence --> Resume
    Evidence ..> Taxonomy
    Resume "1" --> "*" JobMatch
    LearningRoadmap "1" *-- "*" RoadmapTask
    MockInterview "1" *-- "*" InterviewAnswer
```

## Authentication sequence

```mermaid
sequenceDiagram
    actor Student
    participant Browser
    participant API
    participant PostgreSQL
    Student->>Browser: Submit email and password
    Browser->>API: POST /api/auth/login
    API->>PostgreSQL: Read account and Argon2id hash
    API->>PostgreSQL: Store refresh-token hash
    API-->>Browser: JWT and HTTP-only refresh cookie
    Browser->>API: Access private route with JWT
    API->>PostgreSQL: Check active session and ownership
    API-->>Browser: User-owned resource
    Browser->>API: POST /api/auth/refresh with cookie
    API->>PostgreSQL: Revoke old token and store new hash
    API-->>Browser: Replacement JWT and refresh cookie
```
