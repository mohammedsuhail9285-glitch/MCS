from __future__ import annotations


def _quiz(client, student, title="Python Foundations Quiz"):
    a = [x for x in client.get("/api/v1/assessments", headers=student).json()["items"] if x["title"] == title][0]
    return a


def _correct_answers(client, trainer, a):
    body = client.get(f"/api/v1/assessments/{a['id']}", headers=trainer).json()
    out = []
    for q in body["questions"]:
        sel = [o["id"] for o in q["options"] if o["is_correct"]]
        txt = ""
        if q["type"] == "short_answer":
            txt = "identify inputs and outputs before writing code" if "decomposing" in q["prompt"] else \
                  "tests protect existing behaviour during refactoring"
        out.append({"question_id": q["id"], "selected_option_ids": sel, "text_answer": txt})
    return out


def test_quiz_attempt_submit_result_and_history(client, student, trainer):
    a = _quiz(client, student)
    att = client.post(f"/api/v1/assessments/{a['id']}/attempts", headers=student)
    assert att.status_code == 201
    aid = att.json()["id"]
    for ans in _correct_answers(client, trainer, a):
        r = client.post(f"/api/v1/attempts/{aid}/answer", headers=student, json=ans)
        assert r.status_code == 200, r.text
    sub = client.post(f"/api/v1/attempts/{aid}/submit", headers=student)
    assert sub.status_code == 200 and sub.json()["passed"] is True
    result = client.get(f"/api/v1/attempts/{aid}/result", headers=student)
    assert result.status_code == 200 and result.json()["percentage"] > 80
    assert client.post(f"/api/v1/attempts/{aid}/submit", headers=student).status_code == 200  # idempotent
    hist = client.get(f"/api/v1/assessments/{a['id']}/history", headers=student)
    assert hist.status_code == 200 and hist.json()["items"][0]["status"] == "submitted"


def test_attempt_limit_enforced(client, student):
    a = _quiz(client, student)
    for i in range(3):
        r = client.post(f"/api/v1/assessments/{a['id']}/attempts", headers=student)
        assert r.status_code == 201, r.text
    r = client.post(f"/api/v1/assessments/{a['id']}/attempts", headers=student)
    assert r.status_code == 409


def test_duplicate_answer_rejected_and_empty_submit_rejected(client, student):
    a = _quiz(client, student)
    aid = client.post(f"/api/v1/assessments/{a['id']}/attempts", headers=student).json()["id"]
    assert client.post(f"/api/v1/attempts/{aid}/submit", headers=student).status_code == 422
    q = client.get(f"/api/v1/assessments/{a['id']}", headers=student).json()["questions"][0]
    payload = {"question_id": q["id"], "selected_option_ids": [], "text_answer": ""}
    assert client.post(f"/api/v1/attempts/{aid}/answer", headers=student, json=payload).status_code == 200
    assert client.post(f"/api/v1/attempts/{aid}/answer", headers=student, json=payload).status_code == 409


def test_practical_submission_requires_allowed_file(client, student):
    a = [x for x in client.get("/api/v1/assessments", headers=student).json()["items"] if x["type"] == "project"][0]
    bad = client.post(f"/api/v1/assessments/{a['id']}/submissions", headers=student,
                      data={"title": "bad"}, files={"file": ("malware.exe", b"MZ", "application/octet-stream")})
    assert bad.status_code == 422
    fake_pdf = client.post(f"/api/v1/assessments/{a['id']}/submissions", headers=student,
                           data={"title": "fake"}, files={"file": ("x.pdf", b"not a pdf", "application/pdf")})
    assert fake_pdf.status_code == 422
    good = client.post(f"/api/v1/assessments/{a['id']}/submissions", headers=student,
                       data={"title": "good"}, files={"file": ("x.txt", b"real content", "text/plain")})
    assert good.status_code == 201 and good.json()["checksum"]
