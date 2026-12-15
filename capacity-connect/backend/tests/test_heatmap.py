from __future__ import annotations


def test_heatmap_structure_filters_and_legend(client, trainer):
    cohort = client.get("/api/v1/trainer/cohorts", headers=trainer).json()["items"][0]
    r = client.get(f"/api/v1/trainer/cohorts/{cohort['id']}/heatmap", headers=trainer)
    assert r.status_code == 200
    body = r.json()
    assert body["columns"] and body["rows"] and body["legend"]
    for row in body["rows"]:
        assert len(row["cells"]) == len(body["columns"])
        assert all(c["status"] in body["legend"] for c in row["cells"])
        assert all("score" in c and "freshness" in c for c in row["cells"])
    one = body["columns"][0]["skill_id"]
    filtered = client.get(f"/api/v1/trainer/cohorts/{cohort['id']}/heatmap", headers=trainer,
                          params={"skill_id": one, "sort": "name"}).json()
    assert len(filtered["columns"]) == 1


def test_heatmap_csv_export_and_privacy(client, trainer, student):
    cohort = client.get("/api/v1/trainer/cohorts", headers=trainer).json()["items"][0]
    csv = client.get("/api/v1/trainer/heatmap/export", headers=trainer,
                      params={"cohort_id": cohort["id"]})
    assert csv.status_code == 200 and "text/csv" in csv.headers["content-type"]
    assert "student_name" in csv.text
    assert client.get("/api/v1/trainer/cohorts", headers=student).status_code == 403
    assert client.get("/api/v1/trainer/heatmap/export", headers=student).status_code == 403


def test_trainer_drilldown_is_scoped(client, trainer):
    cohort = client.get("/api/v1/trainer/cohorts", headers=trainer).json()["items"][0]
    h = client.get(f"/api/v1/trainer/cohorts/{cohort['id']}/heatmap", headers=trainer).json()
    sid = h["rows"][0]["student_id"]
    r = client.get(f"/api/v1/trainer/students/{sid}/skill-twin", headers=trainer)
    assert r.status_code == 200 and r.json()["skills"]
    assert "answer" not in str(r.json()).lower()


def test_aggregate_heatmap_without_cohort(client, trainer):
    r = client.get("/api/v1/trainer/heatmap", headers=trainer)
    assert r.status_code == 200
    body = r.json()
    assert body["cohort_id"] is None and body["columns"] and body["legend"]
    assert all(len(row["cells"]) == len(body["columns"]) for row in body["rows"])
