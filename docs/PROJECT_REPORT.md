# SkillBridge AI project report

## Abstract

SkillBridge AI is a career preparation platform for students and graduates. It extracts evidence from PDF and DOCX resumes, recommends career roles, explains job compatibility, and turns skill gaps into a personalized study plan. Written interview practice, resume drafting, and application tracking keep the workflow connected. The core comparison uses scikit-learn and can run locally without paid AI services.

## Problem statement

Students often have a resume and a broad career interest but lack a consistent process for connecting their evidence with job requirements. Separate job boards, resume editors and course lists leave the student to reconcile different skill terms, set priorities and track progress manually.

## Objectives

- Extract documented information and normalize skill names.
- Explain how a resume and profile compare with specific job requirements.
- Convert assessed gaps into a weekly plan and record completed work.
- Provide transparent practice feedback and persistent application management.
- Give administrators control over the catalogue, accounts and reported content.

## Existing and proposed systems

Conventional resume editors focus on the document. Job boards organize vacancies, and learning sites organize courses. SkillBridge brings these tasks into one workflow. A corrected resume and profile become evidence for matching. A chosen role becomes the reference for the gap analysis, learning roadmap and readiness score.

## Requirements and architecture

The application needs Python, Node.js and PostgreSQL for a manual install. Docker Compose provides an alternative. React and Tailwind present the student and admin views. FastAPI validates requests, enforces ownership and calls modular Python services. SQLAlchemy and Alembic define and migrate the relational schema. [Architecture diagrams](ARCHITECTURE.md) · [Database design](DATABASE_DESIGN.md)

## Methodology and implementation

Development started from an empty application checkout. Work proceeded through database setup, account security, parsing and scoring, career planning, interview and resume tools, tracking, analytics, and admin controls. The versioned seed supplies the initial taxonomy, scenarios, learning references and sample listings. User data and catalogue updates persist in PostgreSQL.

A file's extension and signature are checked before extraction. The API normalizes skill aliases and supplies editable extractions. It compares required and optional skills, TF-IDF cosine similarity and optional Sentence Transformer embeddings. Proficiency stays under student control. A prerequisite traversal builds learning weeks, and the interview rubric scores visible indicators in each answer. [Algorithms and worked examples](ML_ALGORITHMS.md)

## Testing and results

The test suite covers PDF and DOCX extraction, malformed files, authentication and isolation, configured weights, gaps, learning progress, heuristic feedback, tracker operations, exports and administrator access. The browser suite follows a synthetic student through the major workflows and checks admin catalogue changes. Its results and screenshots are recorded in the test report. No hiring or human-assessment accuracy has been measured. [Test report](TEST_REPORT.md)

## Limitations

The included listings are sample data. Text-only extraction has no OCR support. Ratings are self-assessed, and interview feedback estimates rubric indicators. Semantic matching uses a separately installed local model. Production email-based recovery requires an additional delivery integration. Current readiness is an evidence summary for the selected role.

## Future scope

OCR for scanned resumes, better multilingual extraction and PDF typography, expanded knowledge quizzes, employer-verified job feeds, calibrated evaluations against human reviewers, and optional audited email delivery would extend the system.

## References

- [FastAPI relational database guide](https://fastapi.tiangolo.com/tutorial/sql-databases/)
- [PostgreSQL documentation](https://www.postgresql.org/docs/current/)
- [Scikit-learn feature extraction](https://scikit-learn.org/stable/modules/feature_extraction.html)
- [Sentence Transformers semantic comparison](https://www.sbert.net/docs/sentence_transformer/usage/semantic_textual_similarity.html)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
