import io

import pymupdf
import pytest
from docx import Document
from sqlalchemy import func, select

from app.ml.scoring import score_match, tfidf_similarity
from app.ml.skills import Taxonomy
from app.models.entities import CareerRole, InterviewQuestion, Job, Skill
from tests.conftest import create_account

TEXT = (
    "River Morgan\nriver@example.com\nSummary\nSoftware student\n"
    "Education\nBCA, Example University\nSkills\nPython, JS, React.js, PostgreSQL, C++, C#\n"
    "Projects\nWorked on a course dashboard"
)


def make_resume(extension, text=TEXT):
    if extension == "pdf":
        with pymupdf.open() as doc:
            doc.new_page().insert_text((35, 60), text, fontsize=11)
            return doc.tobytes()
    doc = Document()
    for line in text.splitlines():
        doc.add_paragraph(line)
    output = io.BytesIO()
    doc.save(output)
    return output.getvalue()


def test_catalogue_and_boundaries(db_session):
    assert db_session.scalar(select(func.count()).select_from(Skill)) >= 150
    assert db_session.scalar(select(func.count()).select_from(CareerRole)) == 16
    assert db_session.scalar(select(func.count()).select_from(Job)) == 64
    assert db_session.scalar(select(func.count()).select_from(InterviewQuestion)) == 112
    taxonomy = Taxonomy.load(db_session)
    def names(text):
        return {taxonomy.name(key) for key in taxonomy.find(text)}
    assert names("JS React.js Postgres ML NLP C C++ C# Java") == {
        "JavaScript", "React", "PostgreSQL", "Machine Learning", "Natural Language Processing", "C", "C++", "C#", "Java",
    }
    assert names("JavaScripted JavaBeans CLang compact city go src.js") == set()
    assert names("JavaScript, TypeScript, C++ and C#.") == {"JavaScript", "TypeScript", "C++", "C#"}


def test_scores_have_explainable_weights(monkeypatch):
    monkeypatch.setattr("app.ml.scoring.semantic_similarity", lambda *_: None)
    outcome = score_match({1}, {1, 2}, set(), "python postgres", "python postgres", str)
    assert outcome["components"] == {
        "required_coverage": 50, "semantic_similarity": None, "tfidf_similarity": 100, "optional_coverage": None,
    }
    assert outcome["overall"] == pytest.approx(72.2)
    assert outcome["weights"] == {"required_coverage": 55.56, "tfidf_similarity": 44.44}
    assert outcome["missing_required"] == ["2"]
    monkeypatch.setattr("app.ml.scoring.semantic_similarity", lambda *_: .8)
    assert score_match({1}, {1, 2}, {3}, "python", "python", str)["overall"] == 60
    assert tfidf_similarity("", "python") == 0
    assert tfidf_similarity("python", "react") == 0


@pytest.mark.parametrize("extension", ["pdf", "docx"])
def test_real_upload_corrections_and_private_files(clients, extension):
    client = clients()
    other = clients()
    create_account(client)
    create_account(other)
    response = client.post("/api/resumes", files={"file": (f"resume.{extension}", make_resume(extension))})
    assert response.status_code == 201, response.text
    resume = response.json()
    resume_id = resume["id"]
    assert resume["analysis"]["email"] == "river@example.com"
    assert resume["analysis"]["sections"]["education"] == ["BCA, Example University"]
    assert resume["completeness"] == 100
    assert {skill["name"] for skill in resume["skills"]} == {"Python", "JavaScript", "React", "PostgreSQL", "C++", "C#"}
    assert other.get(f"/api/resumes/{resume_id}/source").status_code == 404
    assert client.get(f"/api/resumes/{resume_id}/source").content.startswith(b"%PDF" if extension == "pdf" else b"PK")
    kept = [item["id"] for item in resume["skills"] if item["name"] == "Python"]
    corrected = client.put(f"/api/resumes/{resume_id}/skills", json={"skill_ids": kept}).json()
    assert [(item["name"], item["confirmed"]) for item in corrected["skills"]] == [("Python", True)]
    assert client.delete(f"/api/resumes/{resume_id}").status_code == 204
    assert client.get(f"/api/resumes/{resume_id}").status_code == 404


def test_file_rejections(clients):
    client = clients()
    create_account(client)
    for filename, content, code in [
        ("bad.pdf", b"plain text", 415),
        ("bad.pdf", b"%PDF-corrupt", 422),
        ("bad.docx", b"PK\x03\x04corrupt", 422),
        ("empty.pdf", make_resume("pdf", ""), 422),
        ("large.pdf", b"x" * (5 * 1024 * 1024 + 1), 413),
    ]:
        assert client.post("/api/resumes", files={"file": (filename, content)}).status_code == code


def test_gap_match_and_regeneration(clients):
    client = clients()
    create_account(client)
    roles = client.get("/api/careers").json()
    role = next(item for item in roles if item["name"] == "Backend Developer")
    skill_ids = {item["name"]: item["id"] for item in client.get("/api/skills").json()}
    python = skill_ids["Python"]
    assert client.put(f"/api/skills/mine/{python}", json={"proficiency": 4}).status_code == 200
    gap = client.get(f"/api/careers/{role['id']}/gaps").json()
    assert gap["coverage"] == 20
    assert next(item for item in gap["skills"] if item["name"] == "Python")["status"] == "Matched"
    assert next(item for item in gap["skills"] if item["name"] == "PostgreSQL")["status"] == "Missing"
    match = client.post("/api/jobs/custom-match", json={"title": "Python Engineer", "description": "Required: Python, PostgreSQL. Preferred: Docker."})
    assert match.status_code == 201, match.text
    assert match.json()["components"]["required_coverage"] == 50
    assert match.json()["missing_optional"] == ["Docker"]
    report = client.post(f"/api/careers/{role['id']}/gaps/reports").json()
    assert client.get(f"/api/careers/gaps/reports/{report['id']}/pdf").content.startswith(b"%PDF")
    plan = client.post("/api/roadmaps", json={"role_id": role["id"], "weekly_hours": 2}).json()
    assert plan["tasks"][0]["skill"] != "Python"
    first = plan["tasks"][0]
    updated = client.patch(f"/api/roadmaps/{plan['id']}/tasks/{first['id']}", json={"completed": True})
    assert updated.json()["progress"] > 0
    regenerated = client.post("/api/roadmaps", json={"role_id": role["id"], "weekly_hours": 1}).json()
    assert regenerated["tasks"][0]["id"] == first["id"]
    assert regenerated["tasks"][0]["completed"]
    assert all(task["hours"] == 1 for task in regenerated["tasks"] if not task["completed"])
    assert client.get("/api/roadmaps").json()[0] == regenerated


def test_optional_quiz_grades_without_changing_proficiency(clients):
    student = clients()
    create_account(student)
    catalogue = student.get("/api/skills/quizzes").json()
    skill = next(item for item in catalogue if item["name"] == "SQL")
    path = f"/api/skills/{skill['id']}/quiz"
    quiz = student.get(path).json()
    assert len(quiz) == 2
    assert "answer" not in quiz[0]
    feedback = student.post(path, json={"answers": {item["id"]: index * 2 for index, item in enumerate(quiz)}})
    assert feedback.status_code == 200
    assert feedback.json()["correct"] == 2
    assert student.get("/api/skills/mine").json() == []
