from __future__ import annotations


def test_consent_unpredictable_slug_revocation_and_privacy(client, student):
    no_consent = client.post("/api/v1/portfolios/me/publish", headers=student,
                             json={"display_name": "A", "consent": False})
    assert no_consent.status_code == 422
    p = client.post("/api/v1/portfolios/me/publish", headers=student,
                   json={"display_name": "Aarav Kumar (Demo)", "consent": True,
                         "include_skills": True, "include_projects": False,
                         "include_certificates": False, "include_readiness": False}).json()
    slug = p["slug"]
    assert len(slug) >= 32 and p["is_active"] and p["consent_at"]
    assert all(i["item_type"] == "skill" and i["is_approved"] for i in p["items"])
    public = client.get(f"/api/v1/public/portfolios/{slug}")
    assert public.status_code == 200
    body = public.json()
    assert body["verified_skills"] and body["target_role_readiness"] is None
    assert "password" not in str(body).lower() and "is_correct" not in str(body).lower()
    assert "assessment_responses" not in str(body).lower()
    revoke = client.post("/api/v1/portfolios/me/revoke", headers=student)
    assert revoke.status_code == 200
    assert client.get(f"/api/v1/public/portfolios/{slug}").status_code == 404


def test_unapproved_items_are_not_public(client, student):
    p = client.post("/api/v1/portfolios/me/publish", headers=student,
                    json={"display_name": "Aarav Demo", "consent": True}).json()
    r = client.patch("/api/v1/portfolios/me/items", headers=student,
                     json=[{"item_type": "skill", "ref_id": "x", "title": "Hidden",
                            "summary": "private", "is_approved": False}])
    assert r.status_code == 200
    body = client.get(f"/api/v1/public/portfolios/{p['slug']}").json()
    assert "Hidden" not in str(body)
