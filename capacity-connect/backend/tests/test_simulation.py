from __future__ import annotations


def test_simulation_never_modifies_verified_records(client, student):
    cat = client.get("/api/v1/simulations/catalogue", headers=student).json()
    assert cat["items"] and "assumption" in cat
    ids = [x["course_id"] for x in cat["items"][:2]]
    before = client.get("/api/v1/skill-twin/me", headers=student).json()
    before_ev = client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"]
    r = client.post("/api/v1/simulations", headers=student,
                    json={"name": "Plan A", "selections": [{"course_id": i} for i in ids]})
    assert r.status_code == 201
    body = r.json()
    assert body["persisted"] is False and body["evidence_created"] == 0
    assert "not a guaranteed" in body["disclaimer"].lower()
    assert body["projected_readiness"] >= body["baseline_readiness"]
    assert body["skill_projections"] and all("current_score" in s and "projected_score" in s
                                             for s in body["skill_projections"])
    assert body["assumptions"] and all("formula" in a for a in body["assumptions"])
    after = client.get("/api/v1/skill-twin/me", headers=student).json()
    assert after["skills"] == before["skills"]
    assert client.get("/api/v1/skill-twin/me/evidence", headers=student).json()["items"] == before_ev
    saved = client.get(f"/api/v1/simulations/{body['id']}", headers=student)
    assert saved.status_code == 200 and saved.json()["disclaimer"]


def test_compare_alternative_paths(client, student):
    cat = client.get("/api/v1/simulations/catalogue", headers=student).json()["items"]
    ids = [x["course_id"] for x in cat[:2]]
    r = client.post("/api/v1/simulations/compare", headers=student,
                    json={"paths": [[{"course_id": ids[0]}], [{"course_id": ids[1]}]],
                          "names": ["Path A", "Path B"]})
    assert r.status_code == 200 and len(r.json()["paths"]) == 2
    assert r.json()["recommended"] in ("Path A", "Path B")
    assert r.json()["persisted"] is False
