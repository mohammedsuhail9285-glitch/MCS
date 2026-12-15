from __future__ import annotations


def test_course_catalogue_and_filters(client, student):
    r = client.get("/api/v1/courses", headers=student)
    assert r.status_code == 200 and r.json()["total"] >= 4
    assert all("enrolled" in c and "module_count" in c for c in r.json()["items"])
    assert client.get("/api/v1/courses", headers=student, params={"q": "Python"}).json()["total"] >= 1
    assert client.get("/api/v1/courses", headers=student, params={"q": "no-such-course"}).json()["total"] == 0


def test_course_detail_modules_lessons_resources(client, student):
    c = next(c for c in client.get("/api/v1/courses", headers=student).json()["items"] if "Python" in c["title"])
    d = client.get(f"/api/v1/courses/{c['id']}", headers=student)
    assert d.status_code == 200
    body = d.json()
    assert body["modules"] and body["modules"][0]["lessons"]
    assert body["resources"] and body["skill_mappings"]
    assert "content" not in body or body["modules"][0]["lessons"][0]["content"] != ""


def test_enrolment_is_idempotent_and_tracks_progress(client, student):
    course = next(c for c in client.get("/api/v1/courses", headers=student).json()["items"]
                  if "Frontend" in c["title"])
    r = client.post(f"/api/v1/courses/{course['id']}/enroll", headers=student)
    assert r.status_code == 201
    again = client.post(f"/api/v1/courses/{course['id']}/enroll", headers=student)
    assert again.json().get("message") == "Already enrolled"
    detail = client.get(f"/api/v1/courses/{course['id']}", headers=student).json()
    lesson = detail["modules"][0]["lessons"][0]
    done = client.post(f"/api/v1/lessons/{lesson['id']}/complete", headers=student)
    assert done.status_code == 200 and done.json()["progress_pct"] > 0
    assert "never creates verified skill evidence" in done.json()["note"]
    progress = client.get(f"/api/v1/courses/{course['id']}/progress", headers=student)
    assert progress.json()["completed_lessons"] == [lesson["id"]]


def test_course_completion_issues_verifiable_certificate(client, student):
    course = next(c for c in client.get("/api/v1/courses", headers=student).json()["items"]
                  if "Frontend" in c["title"])
    client.post(f"/api/v1/courses/{course['id']}/enroll", headers=student)
    detail = client.get(f"/api/v1/courses/{course['id']}", headers=student).json()
    for m in detail["modules"]:
        for l in m["lessons"]:
            client.post(f"/api/v1/lessons/{l['id']}/complete", headers=student)
    certs = client.get("/api/v1/certificates/me", headers=student).json()["items"]
    assert any(c["code"].startswith("CC-") for c in certs)
    code = certs[0]["code"]
    v = client.get(f"/api/v1/certificates/verify/{code}")
    assert v.status_code == 200 and v.json()["valid"] is True
    assert client.get("/api/v1/certificates/verify/NO-SUCH-CODE").json()["valid"] is False


def test_course_skill_map_is_trainer_configurable(client, trainer, student):
    course = next(c for c in client.get("/api/v1/courses", headers=student).json()["items"]
                  if "Python" in c["title"])
    skill = client.get("/api/v1/skills", headers=trainer).json()["items"][0]
    r = client.put(f"/api/v1/courses/{course['id']}/skill-map", headers=trainer,
                   json=[{"skill_id": skill["id"], "projected_gain": 12, "confidence": 0.5,
                          "rationale": "test mapping"}])
    assert r.status_code == 200 and r.json()["items"][0]["projected_gain"] == 12
    assert client.put(f"/api/v1/courses/{course['id']}/skill-map", headers=student,
                      json=[]).status_code == 403
