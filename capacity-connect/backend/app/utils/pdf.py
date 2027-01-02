"""Real PDF generation for the Verified Skill Passport and certificates."""
from __future__ import annotations

import io
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def _styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="CCSmall", parent=styles["Normal"], fontSize=8, leading=10, textColor=colors.HexColor("#475569")))
    styles.add(ParagraphStyle(name="CCHead", parent=styles["Heading1"], fontSize=20, textColor=colors.HexColor("#0f766e")))
    return styles


def build_skill_passport(data: dict[str, Any]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                            topMargin=16 * mm, bottomMargin=16 * mm, title="CAPACITY CONNECT — Verified Skill Passport")
    styles = _styles()
    story: list[Any] = [
        Paragraph("CAPACITY CONNECT 2.0", styles["CCHead"]),
        Paragraph("Verified Skill Passport", styles["Heading2"]),
        Spacer(1, 4 * mm),
        Paragraph(f"<b>Student:</b> {_esc(data['student_name'])}", styles["Normal"]),
        Paragraph(f"<b>Target job role:</b> {_esc(data.get('role_title') or 'Not selected')}", styles["Normal"]),
        Paragraph(f"<b>Role readiness:</b> {data.get('readiness_percentage', 0):g}% "
                  f"(weighted verified attainment)", styles["Normal"]),
        Paragraph(f"<b>Generated:</b> {_esc(data['generated_at'])}", styles["Normal"]),
        Paragraph(f"<b>Verification ID:</b> {_esc(data['verification_id'])}", styles["Normal"]),
        Spacer(1, 5 * mm),
        Paragraph("Verified competencies", styles["Heading3"]),
        Paragraph("Scores below are derived only from stored, verified evidence. "
                  "What-If projections are NOT verified scores and are not included as evidence.", styles["CCSmall"]),
        Spacer(1, 2 * mm),
    ]
    rows = [["Competency", "Verified score", "Level", "Evidence", "Freshness"]]
    for s in data.get("skills", []):
        rows.append([_esc(s["skill_name"]), f"{s['verified_score']:g}", _esc(s["level"]),
                     str(s["evidence_count"]), _esc(s.get("freshness", "fresh"))])
    if len(rows) == 1:
        rows.append(["No verified competencies yet", "-", "-", "0", "-"])
    table = Table(rows, colWidths=[52 * mm, 25 * mm, 32 * mm, 20 * mm, 40 * mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f1f5f9")]),
    ]))
    story += [table, Spacer(1, 5 * mm), Paragraph("Verified evidence summaries", styles["Heading3"])]
    for e in data.get("evidence", [])[:15]:
        story.append(Paragraph(f"• {_esc(e['skill_name'])} — {e['score']:g}/{e['max_score']:g} "
                               f"({_esc(e['source_type'])}, {_esc(e['verified_at'])})", styles["CCSmall"]))
    if not data.get("evidence"):
        story.append(Paragraph("No verified evidence on record.", styles["CCSmall"]))
    story += [Spacer(1, 4 * mm), Paragraph("Certificates", styles["Heading3"])]
    for c in data.get("certificates", []):
        story.append(Paragraph(f"• {_esc(c['title'])} — {_esc(c['code'])}", styles["CCSmall"]))
    if not data.get("certificates"):
        story.append(Paragraph("No certificates issued.", styles["CCSmall"]))
    story += [Spacer(1, 6 * mm),
              Paragraph("This document reflects real authenticated student data at the generation date. "
                        "Verify the identifier with the issuing institution.", styles["CCSmall"])]
    doc.build(story)
    return buf.getvalue()


def build_certificate_pdf(data: dict[str, Any]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, title="Certificate of Completion")
    st = _styles()
    doc.build([
        Paragraph("CAPACITY CONNECT 2.0", st["CCHead"]),
        Spacer(1, 20 * mm),
        Paragraph("Certificate of Completion", st["Title"]),
        Spacer(1, 10 * mm),
        Paragraph(f"This certifies that <b>{_esc(data['student_name'])}</b> completed", st["Normal"]),
        Paragraph(f"<b>{_esc(data['course_title'])}</b>", st["Heading2"]),
        Spacer(1, 8 * mm),
        Paragraph(f"Issued: {_esc(data['issued_at'])}", st["Normal"]),
        Paragraph(f"Verification code: <b>{_esc(data['code'])}</b>", st["Normal"]),
        Paragraph(f"Verify at: {_esc(data['verification_url'])}", st["CCSmall"]),
    ])
    return buf.getvalue()


def _esc(v: Any) -> str:
    return (str(v).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))
