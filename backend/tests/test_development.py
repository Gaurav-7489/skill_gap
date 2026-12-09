import pymupdf

from app.ml.interviews import evaluate_answer
from tests.conftest import create_account


def test_rubric_expected_concepts(monkeypatch):
    monkeypatch.setattr("app.ml.interviews.semantic_similarity", lambda *_: None)
    relevant = evaluate_answer("First I built a Python test. The result shows that the example handles duplicate submissions.",
                               ["python", "test", "example"], "Python and a test", "Technical")
    irrelevant = evaluate_answer("I like this job.", ["python", "test", "example"], "Python and a test", "Technical")
    assert relevant["scores"]["concept_coverage"] == 100
    assert relevant["scores"]["structure"] == 100
    assert irrelevant["scores"]["concept_coverage"] == 0
    assert relevant["overall"] > irrelevant["overall"]
    assert "heuristic" in relevant["assessment"].lower()


def test_interview_persists_answers_and_readiness(clients):
    student = clients()
    other = clients()
    create_account(student)
    create_account(other)
    roles = student.get("/api/careers").json()
    role = next(item for item in roles if item["name"] == "Frontend Developer")
    assert student.put("/api/profile", json={"name": "River Morgan", "target_role_id": role["id"]}).status_code == 200
    session = student.post("/api/interviews", json={"role_id": role["id"], "difficulty": "Beginner"}).json()
    assert session["overall"] is None
    assert other.get(f"/api/interviews/{session['id']}").status_code == 404
    for item in session["questions"]:
        assert item["example"] is None
        reply = student.put(f"/api/interviews/{session['id']}/answers/{item['id']}",
                            json={"answer": "First I built an HTML example and used a keyboard test. The result shaped my motivation for learning accessible design."})
        assert reply.status_code == 200, reply.text
    report = reply.json()["report"]
    assert report["questions_answered"] == 2
    assert report["overall"] > 0
    assert student.get("/api/interviews").json()[0]["overall"] == report["overall"]
    analytics = student.get("/api/analytics").json()
    assert analytics["overall"] == report["overall"]
    assert analytics["weights"] == {"interviews": 100}
    assert analytics["history"][-1]["overall"] == report["overall"]


def test_application_crud_saved_jobs_and_pdf(clients):
    student = clients()
    other = clients()
    create_account(student)
    create_account(other)
    job = student.get("/api/jobs?limit=1").json()["items"][0]
    assert student.put(f"/api/jobs/{job['id']}/saved").status_code == 204
    assert student.get("/api/jobs?saved_only=true").json()["total"] == 1
    payload = {"company": "Example Works", "title": "Python Engineer", "job_id": job["id"], "notes": "Ask about mentoring."}
    response = student.post("/api/applications", json=payload)
    assert response.status_code == 201, response.text
    path = f"/api/applications/{response.json()['id']}"
    assert other.get(path).status_code == 404
    assert student.put(path, json={**payload, "application_date": "2026-12-09"}).json()["application_date"] == "2026-12-09"
    updated = student.patch(f"{path}/status", json={"status": "Interview"}).json()
    assert [item["action"] for item in updated["history"]] == ["Status changed", "Edited", "Created"]
    assert student.get("/api/applications").json()["stats"]["Interview"] == 1
    assert student.delete(path).status_code == 204
    assert student.get(path).status_code == 404
    assert student.delete(f"/api/jobs/{job['id']}/saved").status_code == 204
    response = student.post("/api/resumes/builder/drafts", json={
        "title": "Application resume", "template": "modern",
        "content": {"name": "River Morgan", "contact": "river@example.com", "projects": "Library loan dashboard"},
    })
    assert response.status_code == 201, response.text
    pdf_path = f"/api/resumes/builder/drafts/{response.json()['id']}/pdf"
    assert other.get(pdf_path).status_code == 404
    pdf = student.get(pdf_path)
    assert pdf.headers["content-type"] == "application/pdf"
    with pymupdf.open(stream=pdf.content, filetype="pdf") as doc:
        assert "Library loan dashboard" in doc[0].get_text()
        assert "River Morgan" in doc[0].get_text()


def test_admin_catalogue_and_report_lifecycle(clients):
    student = clients()
    admin = clients()
    student_id = create_account(student)["user"]["id"]
    assert student.get("/api/admin").status_code == 403
    auth = admin.post("/api/auth/login", json={"email": "admin@example.com", "password": "SkillBridgeAdmin2026!"})
    assert auth.status_code == 200
    admin.headers["Authorization"] = f"Bearer {auth.json()['access_token']}"
    role = student.get("/api/careers").json()[0]
    catalogue = "/api/admin/catalogue"
    from uuid import uuid4
    skill_name = f"Test skill {uuid4().hex[:8]}"
    skill = admin.post(f"{catalogue}/skills", json={"name": skill_name, "category": "Test", "aliases": ["Alias " + skill_name]}).json()
    skill_id = skill["id"]
    resource = admin.post(f"{catalogue}/resources", json={"title": "Python tutorial", "url": "https://docs.python.org/3/tutorial/", "skill_id": skill_id}).json()
    job_payload = {"title": "Test vacancy " + skill_name, "company": "Example Studio", "location": "Remote", "level": "Entry level",
                   "description": "Work with other team members to improve software quality.", "role_id": role["id"], "required_ids": [skill_id]}
    job = admin.post(f"{catalogue}/jobs", json=job_payload).json()
    assert admin.put(f"{catalogue}/jobs/{job['id']}", json={**job_payload, "location": "Delhi"}).json()["location"] == "Delhi"
    question = admin.post(f"{catalogue}/questions", json={
        "role_id": role["id"], "prompt": "Explain an example of this " + skill_name, "difficulty": "Beginner",
        "category": "Technical", "concepts": ["validation", "evidence"], "exemplar": "Consider evidence from a test result.",
    }).json()
    report = student.post("/api/notifications/reports", json={"kind": "job", "target_id": job["id"], "reason": "Sample data issue"}).json()
    assert admin.patch(f"/api/admin/reports/{report['id']}", json={"status": "Reviewed"}).json()["status"] == "Reviewed"
    for group, entry in (("questions", question), ("jobs", job), ("resources", resource), ("skills", skill)):
        assert admin.delete(f"{catalogue}/{group}/{entry['id']}").status_code == 204
    assert len(admin.get("/api/admin/activities").json()) >= 10
    assert admin.patch(f"/api/admin/users/{student_id}", json={"active": False}).status_code == 200
    assert student.get("/api/profile").status_code == 401
    assert admin.patch(f"/api/admin/users/{student_id}", json={"active": True}).status_code == 200
    assert student.post("/api/auth/refresh").status_code == 401
