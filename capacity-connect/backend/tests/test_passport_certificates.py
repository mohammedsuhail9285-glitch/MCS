from __future__ import annotations


def test_skill_passport_pdf_contains_real_authenticated_data(client, student):
    twin = client.get("/api/v1/skill-twin/me", headers=student).json()
    r = client.get("/api/v1/skill-passport/me/pdf", headers=student)
    assert r.status_code == 200 and r.headers["content-type"] == "application/pdf"
    assert r.content.startswith(b"%PDF-") and len(r.content) > 1500
    import io
    from pypdf import PdfReader
    text = "".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(r.content)).pages)
    assert "Verified Skill Passport" in text
    assert "Aarav" in text and "Role readiness" in text
    assert str(twin["readiness_percentage"]) in text


def test_certificate_pdf_and_public_verification(client, student):
    certs = client.get("/api/v1/certificates/me", headers=student).json()["items"]
    assert certs
    c = certs[0]
    v = client.get(f"/api/v1/certificates/verify/{c['code']}")
    assert v.status_code == 200 and v.json()["valid"] is True
    pdf = client.get(f"/api/v1/certificates/{c['id']}/pdf", headers=student)
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF-")
    other = client.post("/api/v1/auth/login", json={
        "email": "demo.student2@capacityconnect.dev", "password": "Demo@Student234"})
    h2 = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert client.get(f"/api/v1/certificates/{c['id']}/pdf", headers=h2).status_code == 404
