"""Development-only synthetic demo data. Refuses to run in production.

Usage:  python -m app.db.seed --demo            (idempotent)
        python -m app.db.seed --demo-if-empty   (Docker startup)
        python -m app.db.seed --reset-demo     (deletes ONLY is_demo rows first)
"""
from __future__ import annotations

import argparse
import io
from datetime import datetime, timedelta, timezone

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password, secure_random_slug
from app.db.bootstrap import ensure_roles
from app.db.session import SessionLocal
from app.models.assessment import (
    Assessment, GradingRubric, Question, QuestionOption, RubricCriterion,
)
from app.models.competency import (
    CompetencyFramework, CompetencyRequirement, CourseSkillMapping, JobRole, Skill, SkillCategory,
)
from app.models.engagement import Badge, Certificate, LearningStreak, Notification, OfflinePackMetadata
from app.models.identity import (
    Cohort, CohortMember, Institution, Role, StudentProfile, TrainerExpertise, TrainerProfile, User, UserRole,
)
from app.models.intelligence import (
    Document, LearningPath, LearningPathItem, Recommendation, SkillEvidence, SimulationSession,
)
from app.models.learning import Course, CourseModule, Enrollment, LearningResource, Lesson
from app.services.evidence_service import (
    recompute_skill, recalculate_readiness, refresh_gamification,
)
from app.services.notifications import notify

DEMO_TAG = "DEMO"
NOW = datetime.now(timezone.utc)


def _user(db: Session, email: str, name: str, role: str, password: str) -> User:
    u = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if u:
        return u
    u = User(email=email, password_hash=hash_password(password), full_name=name,
             locale="en", is_demo=True)
    db.add(u)
    db.flush()
    r = db.execute(select(Role).where(Role.name == role)).scalar_one()
    db.add(UserRole(user_id=u.id, role_id=r.id))
    db.flush()
    return u


def _student_profile(db: Session, u: User, inst: Institution, cohort: Cohort, role_id: str | None = None) -> StudentProfile:
    p = db.execute(select(StudentProfile).where(StudentProfile.user_id == u.id)).scalar_one_or_none()
    if not p:
        p = StudentProfile(user_id=u.id, institution_id=inst.id, cohort_id=cohort.id,
                           display_name=u.full_name, public_name=u.full_name,
                           target_job_role_id=role_id, onboarding_completed=True)
        db.add(p)
    db.flush()
    return p


def _sample_pdf() -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    pages = [
        [
            "CAPACITY CONNECT - Databases in Practice (SYNTHETIC DEMO MATERIAL)",
            "An index is a data structure that lets the database find rows without scanning the whole table.",
            "A B-tree index keeps keys sorted, so equality and range lookups are fast.",
            "Indexes speed up reads but add storage and slow down inserts and updates.",
            "A transaction groups statements so they either all commit or all roll back (atomicity).",
            "Normalisation removes redundant data; joins recombine the normalised tables.",
            "Use EXPLAIN to inspect the query plan before optimising a slow query.",
        ],
        [
            "CAPACITY CONNECT - Backend API Project Brief (SYNTHETIC DEMO MATERIAL)",
            "A REST API exposes resources with stable URLs and standard HTTP verbs.",
            "Validate every request on the server, even if the client validates too.",
            "Return explicit status codes: 201 for creation, 404 for missing, 422 for invalid input.",
            "Structured logging and tests make an API maintainable and observable.",
            "Problem solving means decomposing a requirement into small verifiable steps.",
            "Documentation explains the contract so other developers can integrate safely.",
        ],
    ]
    for i, lines in enumerate(pages, start=1):
        y = 780
        for line in lines:
            c.drawString(60, y, line)
            y -= 22
        c.drawString(60, 40, f"Page {i}")
        c.showPage()
    c.save()
    return buf.getvalue()


def reset_demo(db: Session) -> None:
    """Delete ONLY rows explicitly tagged as demo (or owned by demo users).

    Never drops a database and never deletes user-created rows.
    """
    from app.models.engagement import PublicPortfolio, PortfolioItem
    from app.models.intelligence import (
        AIContentDraft, AIOperation, DoubtConversation, DoubtMessage, DocumentChunk,
        DocumentEmbedding, RoleReadinessSnapshot, SkillFreshness, SkillScoreHistory, UserSkill,
    )
    from app.models.assessment import AssessmentAttempt, AssessmentResponse, PracticalSubmission

    demo_ids = [r[0] for r in db.execute(select(User.id).where(User.is_demo.is_(True))).all()]
    demo_course_ids = [r[0] for r in db.execute(select(Course.id).where(Course.is_demo.is_(True))).all()]
    demo_assessment_ids = [r[0] for r in db.execute(select(Assessment.id).where(Assessment.is_demo.is_(True))).all()]
    demo_attempt_ids = [r[0] for r in db.execute(
        select(AssessmentAttempt.id).where(AssessmentAttempt.assessment_id.in_(demo_assessment_ids))
    ).all()] if demo_assessment_ids else []
    demo_rubric_ids = [r[0] for r in db.execute(
        select(GradingRubric.id).where(GradingRubric.assessment_id.in_(demo_assessment_ids))
    ).all()] if demo_assessment_ids else []
    demo_question_ids = [r[0] for r in db.execute(
        select(Question.id).where(Question.assessment_id.in_(demo_assessment_ids))
    ).all()] if demo_assessment_ids else []
    demo_module_ids = [r[0] for r in db.execute(
        select(CourseModule.id).where(CourseModule.course_id.in_(demo_course_ids))
    ).all()] if demo_course_ids else []
    demo_lesson_ids = [r[0] for r in db.execute(
        select(Lesson.id).where(Lesson.module_id.in_(demo_module_ids))
    ).all()] if demo_module_ids else []
    demo_submission_ids = [r[0] for r in db.execute(
        select(PracticalSubmission.id).where(PracticalSubmission.student_id.in_(demo_ids))
    ).all()] if demo_ids else []
    demo_eval_ids = [r[0] for r in db.execute(
        select(__import__("app.models.assessment", fromlist=["RubricEvaluation"]).RubricEvaluation.id).where(
            __import__("app.models.assessment", fromlist=["RubricEvaluation"]).RubricEvaluation.submission_id.in_(demo_submission_ids))
    ).all()] if demo_submission_ids else []
    demo_doc_ids = [r[0] for r in db.execute(select(Document.id).where(Document.is_demo.is_(True))).all()]
    demo_conv_ids = [r[0] for r in db.execute(
        select(DoubtConversation.id).where(DoubtConversation.student_id.in_(demo_ids))
    ).all()] if demo_ids else []
    demo_portfolio_ids = [r[0] for r in db.execute(
        select(PublicPortfolio.id).where(PublicPortfolio.student_id.in_(demo_ids))
    ).all()] if demo_ids else []
    demo_path_ids = [r[0] for r in db.execute(
        select(LearningPath.id).where(LearningPath.student_id.in_(demo_ids))
    ).all()] if demo_ids else []

    statements = [
        (SkillEvidence, SkillEvidence.is_demo.is_(True)),
        (SkillScoreHistory, SkillScoreHistory.student_id.in_(demo_ids)),
        (UserSkill, UserSkill.student_id.in_(demo_ids)),
        (SkillFreshness, SkillFreshness.student_id.in_(demo_ids)),
        (RoleReadinessSnapshot, RoleReadinessSnapshot.student_id.in_(demo_ids)),
        (Recommendation, Recommendation.student_id.in_(demo_ids)),
        (SimulationSession, SimulationSession.student_id.in_(demo_ids)),
        (LearningPathItem, LearningPathItem.path_id.in_(demo_path_ids)),
        (LearningPath, LearningPath.id.in_(demo_path_ids)),
        (Notification, Notification.user_id.in_(demo_ids)),
        (Certificate, Certificate.student_id.in_(demo_ids)),
        (LearningStreak, LearningStreak.user_id.in_(demo_ids)),
        (Enrollment, Enrollment.course_id.in_(demo_course_ids)),
        (AssessmentResponse, AssessmentResponse.attempt_id.in_(demo_attempt_ids)),
        (AssessmentAttempt, AssessmentAttempt.id.in_(demo_attempt_ids)),
        (PracticalSubmission, PracticalSubmission.id.in_(demo_submission_ids)),
        (OfflinePackMetadata, OfflinePackMetadata.course_id.in_(demo_course_ids)),
        (DocumentEmbedding, DocumentEmbedding.chunk_id.in_(
            [r[0] for r in db.execute(select(DocumentChunk.id).where(DocumentChunk.document_id.in_(demo_doc_ids))).all()])),
        (DocumentChunk, DocumentChunk.document_id.in_(demo_doc_ids)),
        (Document, Document.id.in_(demo_doc_ids)),
        (DoubtMessage, DoubtMessage.conversation_id.in_(demo_conv_ids)),
        (DoubtConversation, DoubtConversation.id.in_(demo_conv_ids)),
        (AIContentDraft, AIContentDraft.course_id.in_(demo_course_ids)),
        (AIOperation, AIOperation.course_id.in_(demo_course_ids)),
        (PortfolioItem, PortfolioItem.portfolio_id.in_(demo_portfolio_ids)),
        (PublicPortfolio, PublicPortfolio.id.in_(demo_portfolio_ids)),
        (QuestionOption, QuestionOption.question_id.in_(demo_question_ids)),
        (Question, Question.id.in_(demo_question_ids)),
        (RubricCriterion, RubricCriterion.rubric_id.in_(demo_rubric_ids)),
        (GradingRubric, GradingRubric.id.in_(demo_rubric_ids)),
        (Assessment, Assessment.id.in_(demo_assessment_ids)),
        (LearningResource, LearningResource.course_id.in_(demo_course_ids)),
        (Lesson, Lesson.id.in_(demo_lesson_ids)),
        (CourseModule, CourseModule.id.in_(demo_module_ids)),
        (CourseSkillMapping, CourseSkillMapping.course_id.in_(demo_course_ids)),
        (Course, Course.id.in_(demo_course_ids)),
        (CompetencyRequirement, CompetencyRequirement.job_role_id.in_(
            [r[0] for r in db.execute(select(JobRole.id).where(JobRole.is_demo.is_(True))).all()])),
        (JobRole, JobRole.is_demo.is_(True)),
        (TrainerExpertise, TrainerExpertise.trainer_id.in_(demo_ids)),
        (CohortMember, CohortMember.student_id.in_(demo_ids)),
        (Cohort, Cohort.is_demo.is_(True)),
        (StudentProfile, StudentProfile.user_id.in_(demo_ids)),
        (TrainerProfile, TrainerProfile.user_id.in_(demo_ids)),
        (UserRole, UserRole.user_id.in_(demo_ids)),
        (Institution, Institution.is_demo.is_(True)),
        (Skill, Skill.framework_id.in_(
            [r[0] for r in db.execute(select(CompetencyFramework.id).where(
                CompetencyFramework.name == "CC Core Framework v1")).all()])),
        (SkillCategory, SkillCategory.name.in_(("Technical", "Foundational", "Professional"))),
        (CompetencyFramework, CompetencyFramework.name == "CC Core Framework v1"),
        (User, User.id.in_(demo_ids)),
    ]
    for model, cond in statements:
        db.execute(delete(model).where(cond))
    db.flush()

def seed(db: Session) -> dict[str, object]:
    if settings.is_production:
        raise RuntimeError("Refusing to seed demo data when APP_ENV=production")
    ensure_roles(db)
    inst = db.execute(select(Institution).where(Institution.code == "DEMO-INST")).scalar_one_or_none()
    if not inst:
        inst = Institution(name="SIH Demo Institute (synthetic)", code="DEMO-INST", city="Coimbatore", is_demo=True)
        db.add(inst)
        db.flush()

    admin = _user(db, settings.demo_admin_email, "Demo Administrator", "admin", settings.demo_admin_password)
    t1 = _user(db, settings.demo_trainer_email, "Meera Iyer (Demo Trainer)", "trainer", settings.demo_trainer_password)
    t2 = _user(db, "demo.trainer2@capacityconnect.dev", "Arjun Rao (Demo Trainer)", "trainer", "Demo@Trainer456")
    for t in (t1, t2):
        p = db.execute(select(TrainerProfile).where(TrainerProfile.user_id == t.id)).scalar_one_or_none()
        if not p:
            db.add(TrainerProfile(user_id=t.id, institution_id=inst.id, headline="Industry mentor (synthetic)",
                                  qualifications="M.Tech, 8 years of software engineering (synthetic)",
                                  availability="available", capacity=12, is_approved=True,
                                  approved_by=admin.id, approved_at=NOW))

    cats = {}
    for name in ("Technical", "Foundational", "Professional"):
        c = db.execute(select(SkillCategory).where(SkillCategory.name == name)).scalar_one_or_none()
        if not c:
            c = SkillCategory(name=name)
            db.add(c)
        cats[name] = c
    db.flush()
    framework = db.execute(select(CompetencyFramework).where(CompetencyFramework.name == "CC Core Framework v1")).scalar_one_or_none()
    if not framework:
        framework = CompetencyFramework(name="CC Core Framework v1", version="1.0", is_active=True,
                                        description="Synthetic demonstration competency framework")
        db.add(framework)
        db.flush()
    skill_defs = [
        ("PYTHON", "Python", "Technical"), ("DATABASE", "Databases & SQL", "Technical"),
        ("PROBLEM", "Problem Solving", "Foundational"), ("API", "REST API Design", "Technical"),
        ("FRONTEND", "Frontend Fundamentals", "Technical"), ("DATA", "Data Analysis", "Technical"),
        ("ML", "Machine Learning", "Technical"), ("TESTING", "Testing & Quality", "Technical"),
        ("DOCS", "Documentation", "Professional"), ("SYSTEM", "System Design", "Technical"),
    ]
    skills: dict[str, Skill] = {}
    for code, name, cat in skill_defs:
        s = db.execute(select(Skill).where(Skill.code == code)).scalar_one_or_none()
        if not s:
            s = Skill(code=code, name=name, category_id=cats[cat].id, framework_id=framework.id,
                      description=f"{name} competency (synthetic demo framework)")
            db.add(s)
        skills[code] = s
    db.flush()

    role_defs = {
        "Backend Engineer": [("PYTHON", 80, 1.5), ("DATABASE", 70, 1.2), ("PROBLEM", 90, 1.0), ("API", 75, 1.0)],
        "Full-Stack Developer": [("PYTHON", 70, 1.0), ("FRONTEND", 75, 1.2), ("API", 70, 1.0), ("DATABASE", 65, 1.0)],
        "Frontend Developer": [("FRONTEND", 85, 1.5), ("TESTING", 65, 1.0), ("DOCS", 60, 0.8)],
        "Data Analyst": [("DATA", 85, 1.5), ("DATABASE", 75, 1.2), ("DOCS", 65, 0.8)],
        "AI/ML Engineer": [("ML", 85, 1.5), ("PYTHON", 80, 1.2), ("DATA", 75, 1.0)],
        "Software Engineer": [("PYTHON", 70, 1.0), ("PROBLEM", 80, 1.2), ("SYSTEM", 70, 1.0), ("TESTING", 70, 1.0)],
    }
    job_roles: dict[str, JobRole] = {}
    for title, reqs in role_defs.items():
        jr = db.execute(select(JobRole).where(JobRole.title == title)).scalar_one_or_none()
        if not jr:
            jr = JobRole(title=title, description=f"{title} competency profile (synthetic)", is_demo=True)
            db.add(jr)
            db.flush()
            for code, required, weight in reqs:
                db.add(CompetencyRequirement(job_role_id=jr.id, skill_id=skills[code].id,
                                             required_score=required, weight=weight))
        job_roles[title] = jr
    db.flush()

    cohort = db.execute(select(Cohort).where(Cohort.name == "SIH Demo Cohort 2026")).scalar_one_or_none()
    if not cohort:
        cohort = Cohort(name="SIH Demo Cohort 2026", institution_id=inst.id, trainer_id=t1.id,
                        start_date=NOW - timedelta(days=60), end_date=NOW + timedelta(days=120), is_demo=True)
        db.add(cohort)
        db.flush()

    students = [
        ("demo.student@capacityconnect.dev", "Aarav Kumar (Demo Student)", settings.demo_student_password),
        ("demo.student2@capacityconnect.dev", "Priya Sharma (Demo Student)", "Demo@Student234"),
        ("demo.student3@capacityconnect.dev", "Rahul Verma (Demo Student)", "Demo@Student345"),
        ("demo.student4@capacityconnect.dev", "Fatima Begum (Demo Student)", "Demo@Student456"),
        ("demo.student5@capacityconnect.dev", "Karthik Selvan (Demo Student)", "Demo@Student567"),
    ]
    student_users: list[User] = []
    for email, name, pw in students:
        u = _user(db, email, name, "student", pw)
        student_users.append(u)
        _student_profile(db, u, inst, cohort, job_roles["Backend Engineer"].id if len(student_users) == 1 else job_roles["Data Analyst"].id)
        if not db.execute(select(CohortMember.id).where(CohortMember.cohort_id == cohort.id,
                                                      CohortMember.student_id == u.id)).first():
            db.add(CohortMember(cohort_id=cohort.id, student_id=u.id))
    db.flush()

    for t, spec in [(t1, [("PYTHON", 92, 6), ("DATABASE", 85, 5), ("API", 88, 4), ("PROBLEM", 80, 7)]),
                    (t2, [("FRONTEND", 90, 6), ("DATA", 82, 4), ("ML", 78, 3), ("TESTING", 85, 5)])]:
        for code, level, years in spec:
            if not db.execute(select(TrainerExpertise.id).where(TrainerExpertise.trainer_id == t.id,
                                                              TrainerExpertise.skill_id == skills[code].id)).first():
                db.add(TrainerExpertise(trainer_id=t.id, skill_id=skills[code].id, level=level, years=years))
    db.flush()

    course_defs = [
        ("CC-PY101", "Python for Backend Systems", [("Python essentials", ["Variables and control flow", "Functions and modules"]),
                                                     ("Problem solving patterns", ["Decomposition", "Testing a hypothesis"])],
         [("PYTHON", 18, 0.8), ("PROBLEM", 12, 0.7)]),
        ("CC-DB201", "Databases in Practice", [("Relational model", ["Normalisation", "Joins"]),
                                                ("Indexes and query plans", ["B-tree indexes", "EXPLAIN"])],
         [("DATABASE", 22, 0.85), ("SYSTEM", 8, 0.6)]),
        ("CC-PRJ301", "Backend Project Studio", [("Designing an API", ["Resources and verbs", "Validation"]),
                                                  ("Shipping a project", ["Testing", "Documentation"])],
         [("API", 20, 0.8), ("PYTHON", 12, 0.7), ("PROBLEM", 14, 0.75), ("DOCS", 10, 0.7)]),
        ("CC-FE101", "Frontend Foundations", [("Semantic HTML", ["Accessible structure"]),
                                               ("Components and state", ["Rendering data"])],
         [("FRONTEND", 20, 0.8)]),
    ]
    courses: dict[str, Course] = {}
    for idx, (code, title, mods, maps) in enumerate(course_defs):
        c = db.execute(select(Course).where(Course.code == code)).scalar_one_or_none()
        if not c:
            c = Course(code=code, title=title, description=f"{title} — synthetic SIH demonstration course",
                       trainer_id=t1.id if idx < 3 else t2.id, institution_id=inst.id,
                       level="intermediate" if idx else "beginner", status="published",
                       estimated_hours=12 + idx * 4, is_demo=True, published_at=NOW)
            db.add(c)
            db.flush()
            for mi, (mtitle, lessons) in enumerate(mods):
                m = CourseModule(course_id=c.id, title=mtitle, description=f"Synthetic module: {mtitle}",
                                 order_index=mi, estimated_minutes=90)
                db.add(m)
                db.flush()
                for li, ltitle in enumerate(lessons):
                    db.add(Lesson(module_id=m.id, title=ltitle,
                                  summary=f"Summary: {ltitle}. Synthetic lesson notes for the SIH demo.",
                                  content=f"Learning objectives for {ltitle}: understand the concept, apply it in a small exercise, and verify with an assessment.",
                                  objectives=[f"Explain {ltitle}", f"Apply {ltitle} in a practical task"],
                                  order_index=li, duration_minutes=25))
            db.add(LearningResource(course_id=c.id, title=f"{title} — study notes", type="note",
                                    content=f"Synthetic study notes for {title}.", is_downloadable=True))
            for sk, gain, conf in maps:
                db.add(CourseSkillMapping(course_id=c.id, skill_id=skills[sk].id, projected_gain=gain,
                                          confidence=conf, rationale="Declared by synthetic demo course owner"))
        courses[code] = c
    db.flush()

    # RAG documents: one real PDF with page references and one text lesson note.
    from app.rag.service import index_document
    if not db.execute(select(Document.id).where(
            Document.title == "Databases in Practice — course notes")).first():
        index_document(db, course_id=courses["CC-DB201"].id, uploaded_by=t1.id,
                       filename="databases-notes.pdf", declared_type="application/pdf",
                       data=_sample_pdf(), title="Databases in Practice — course notes", is_demo=True)
        index_document(db, course_id=courses["CC-PRJ301"].id, uploaded_by=t1.id,
                       filename="backend-project-brief.txt", declared_type="text/plain",
                       data=("A REST API exposes resources with stable URLs and standard HTTP verbs.\n"
                             "Validate every request on the server, even if the client validates too.\n"
                             "Return explicit status codes: 201 for creation, 404 for missing, 422 for invalid input.\n"
                             "Structured logging and tests make an API maintainable.\n"
                             "Problem solving means decomposing a requirement into small verifiable steps.\n"
                             "Documentation explains the contract so other developers can integrate safely.\n"
                             "This is synthetic SIH demo material.\n").encode(),
                       title="Backend Project Brief — course notes", is_demo=True)
    db.flush()

    def _add_question(a: Assessment, prompt: str, qtype: str, difficulty: int, skill: str,
                       options: list[tuple[str, bool]], hint: str = "", explanation: str = "", points: float = 10):
        q = Question(assessment_id=a.id, skill_id=skills[skill].id, prompt=prompt, type=qtype,
                     difficulty=difficulty, points=points, hint=hint, explanation=explanation,
                     order_index=len(db.execute(select(Question).where(Question.assessment_id == a.id)).scalars().all()))
        db.add(q)
        db.flush()
        for i, (label, correct) in enumerate(options):
            db.add(QuestionOption(question_id=q.id, label=label, is_correct=correct, order_index=i))
        db.flush()
        return q

    quiz = db.execute(select(Assessment).where(Assessment.title == "Python Foundations Quiz")).scalar_one_or_none()
    if not quiz:
        quiz = Assessment(course_id=courses["CC-PY101"].id, title="Python Foundations Quiz",
                          description="Synthetic quiz producing verified Python and problem-solving evidence.",
                          type="quiz", pass_score=60, max_attempts=3, created_by=t1.id,
                          is_published=True, is_demo=True, max_score=60)
        db.add(quiz)
        db.flush()
        _add_question(quiz, "Which keyword defines a function in Python?", "mcq", 1, "PYTHON",
                      [("def", True), ("function", False), ("func", False), ("lambda", False)])
        _add_question(quiz, "Select all immutable Python types.", "multi_select", 3, "PYTHON",
                      [("tuple", True), ("list", False), ("str", True), ("dict", False)])
        _add_question(quiz, "A list preserves insertion order.", "true_false", 2, "PYTHON",
                      [("True", True), ("False", False)])
        _add_question(quiz, "What is the first step in decomposing a problem?", "short_answer", 3, "PROBLEM",
                      [], hint="Think about inputs and outputs.",
                      explanation="identify inputs and outputs before writing code")
        _add_question(quiz, "Which data structure gives O(1) average lookup?", "mcq", 4, "PYTHON",
                      [("dict", True), ("list", False), ("stack", False), ("queue", False)])
        _add_question(quiz, "Why write tests before refactoring?", "short_answer", 5, "PROBLEM",
                      [], hint="Tests protect behaviour.",
                      explanation="tests protect existing behaviour during refactoring")
    db.flush()
    db_quiz = db.execute(select(Assessment).where(Assessment.title == "Databases & SQL Check")).scalar_one_or_none()
    if not db_quiz:
        db_quiz = Assessment(course_id=courses["CC-DB201"].id, title="Databases & SQL Check",
                             description="Synthetic short reassessment for the Databases & SQL competency.",
                             type="quiz", pass_score=60, max_attempts=3, created_by=t1.id,
                             is_published=True, is_demo=True, max_score=30)
        db.add(db_quiz)
        db.flush()
        _add_question(db_quiz, "Which structure lets a database avoid a full table scan?", "mcq", 2, "DATABASE",
                       [("An index", True), ("A trigger", False), ("A view", False), ("A cursor", False)])
        _add_question(db_quiz, "A transaction is atomic.", "true_false", 1, "DATABASE",
                       [("True", True), ("False", False)])
        _add_question(db_quiz, "Which command shows the query plan?", "mcq", 3, "DATABASE",
                       [("EXPLAIN", True), ("DESCRIBE PLAN", False), ("SHOW ALL", False), ("TRACE", False)])
    db.flush()
    adaptive = db.execute(select(Assessment).where(Assessment.title == "Adaptive Problem Solving Quiz")).scalar_one_or_none()
    if not adaptive:
        adaptive = Assessment(course_id=courses["CC-PRJ301"].id, title="Adaptive Problem Solving Quiz",
                               description="Rule-based adaptive quiz: difficulty follows the 80/60 rule.",
                               type="adaptive_quiz", pass_score=60, max_attempts=3,
                               adaptive_enabled=True, created_by=t1.id, is_published=True,
                               is_demo=True, max_score=50, config={"max_questions": 5})
        db.add(adaptive)
        db.flush()
        for d in range(1, 6):
            _add_question(adaptive, f"Level {d}: which step comes first when debugging a failing API request?",
                          "mcq", d, "PROBLEM",
                          [("Reproduce and inspect the request", True), ("Rewrite the whole service", False),
                           ("Add more features", False), ("Ignore the logs", False)],
                          hint="Reproduce before changing anything.", points=10)
    db.flush()
    project = db.execute(select(Assessment).where(Assessment.title == "Backend API Project")).scalar_one_or_none()
    if not project:
        project = Assessment(course_id=courses["CC-PRJ301"].id, title="Backend API Project",
                            description="Synthetic project submission assessed with a structured rubric.",
                            type="project", pass_score=60, max_attempts=5, created_by=t1.id,
                            is_published=True, is_demo=True, max_score=100)
        db.add(project)
        db.flush()
        rubric = GradingRubric(assessment_id=project.id, name="Backend Project Rubric (5 criteria)",
                               description="Synthetic demo rubric; each criterion maps to a competency.",
                               max_score=100, created_by=t1.id)
        db.add(rubric)
        db.flush()
        for i, (name, skill, mx) in enumerate([
            ("Code Quality", "PYTHON", 20), ("Logical Correctness", "PROBLEM", 20),
            ("Documentation", "DOCS", 20), ("Problem Solving", "PROBLEM", 20),
            ("Implementation Quality", "API", 20),
        ]):
            db.add(RubricCriterion(rubric_id=rubric.id, name=name, skill_id=skills[skill].id,
                                   max_score=mx, weight=1, order_index=i,
                                   description=f"{name} — synthetic rubric criterion"))
    db.flush()

    # Enrolments, historical verified evidence (including one stale skill), learning paths.
    main_student = student_users[0]
    for code in ("CC-PY101", "CC-DB201", "CC-PRJ301"):
        c = courses[code]
        if not db.execute(select(Enrollment.id).where(Enrollment.student_id == main_student.id,
                                                     Enrollment.course_id == c.id)).first():
            e = Enrollment(student_id=main_student.id, course_id=c.id, status="active", progress_pct=20 if code == "CC-PY101" else 0)
            db.add(e)
    for u in student_users[1:]:
        if not db.execute(select(Enrollment.id).where(Enrollment.student_id == u.id,
                                                     Enrollment.course_id == courses["CC-DB201"].id)).first():
            db.add(Enrollment(student_id=u.id, course_id=courses["CC-DB201"].id, status="active"))
    db.flush()

    def _historic(u: User, code: str, score: float, days_ago: int, summary: str):
        sid = skills[code].id
        if db.execute(select(SkillEvidence.id).where(SkillEvidence.student_id == u.id,
                                                    SkillEvidence.skill_id == sid,
                                                    SkillEvidence.source_id == f"seed:{u.id[-6:]}:{code}")).first():
            return
        db.add(SkillEvidence(student_id=u.id, skill_id=sid, source_type="assessment",
                              source_id=f"seed:{u.id[-6:]}:{code}", score=score, max_score=100,
                              status="verified", summary=f"{DEMO_TAG}: {summary}",
                              verified_at=NOW - timedelta(days=days_ago), is_demo=True))
        db.flush()
        recompute_skill(db, student_id=u.id, skill_id=sid, note="Synthetic demo baseline evidence")

    _historic(main_student, "PYTHON", 62, 12, "Python Foundations Quiz baseline")
    _historic(main_student, "DATABASE", 70, 128, "Databases quiz (stale → needs refresh)")
    _historic(main_student, "PROBLEM", 45, 20, "Problem-solving quiz baseline")
    _historic(main_student, "API", 40, 35, "REST API short quiz baseline")
    _historic(student_users[1], "DATA", 82, 5, "Data analysis baseline")
    _historic(student_users[1], "DATABASE", 76, 9, "SQL baseline")
    _historic(student_users[2], "PYTHON", 55, 40, "Python baseline")
    _historic(student_users[3], "FRONTEND", 71, 14, "Frontend baseline")
    _historic(student_users[4], "ML", 48, 100, "ML baseline")
    refresh_gamification(db, main_student.id)
    recalculate_readiness(db, main_student.id, trigger="demo_seed")

    if not db.execute(select(LearningPath.id).where(LearningPath.student_id == main_student.id)).first():
        path = LearningPath(student_id=main_student.id, job_role_id=job_roles["Backend Engineer"].id,
                            title="Synthetic Backend Engineer pathway",
                            rationale="Generated from verified competency gaps for the Backend Engineer role.",
                            is_demo=True)
        db.add(path)
        db.flush()
        for i, (code, skill, reason) in enumerate([
            ("CC-PRJ301", "API", "Largest weighted readiness gap: REST API Design."),
            ("CC-PY101", "PYTHON", "Verified Python score is below the required 80."),
            ("CC-DB201", "DATABASE", "Evidence is older than 90 days; short reassessment recommended."),
        ]):
            db.add(LearningPathItem(path_id=path.id, course_id=courses[code].id,
                                    skill_id=skills[skill].id, order_index=i, reason=reason))
        db.add(Recommendation(student_id=main_student.id, kind="course",
                              title="Backend Project Studio",
                              explanation="REST API Design is required at 75 with weight 1.0; verified score is 40. "
                                          "This course declares +20 potential points for the skill.",
                              priority=0.8, skill_id=skills["API"].id, course_id=courses["CC-PRJ301"].id))
        db.add(Recommendation(student_id=main_student.id, kind="reassessment",
                              title="Refresh Databases & SQL",
                              explanation="Databases evidence was verified 128 days ago (≥90). Freshness needs refresh; "
                                          "mastery is not decayed automatically.",
                              priority=0.6, skill_id=skills["DATABASE"].id, course_id=courses["CC-DB201"].id))
        db.add(SimulationSession(student_id=main_student.id, name="Synthetic comparison baseline",
                                 inputs={"course_ids": [courses["CC-DB201"].id]},
                                 projections={"note": "Demo baseline projection; no verified records modified"},
                                 baseline_readiness=40.0, projected_readiness=48.0))
    db.flush()

    # Certificate + offline pack + notifications (synthetic).
    if not db.execute(select(Certificate.id).where(Certificate.student_id == main_student.id)).first():
        db.add(Certificate(student_id=main_student.id, course_id=courses["CC-PY101"].id,
                            code="CC-DEMO-PY101-0001", title="Python for Backend Systems — completion (DEMO)",
                            issued_by=admin.id, status="active",
                            details={"synthetic": True}))
    for code, c in courses.items():
        if not db.execute(select(OfflinePackMetadata.id).where(OfflinePackMetadata.course_id == c.id)).first():
            db.add(OfflinePackMetadata(course_id=c.id, version=1, title=f"{c.title} — offline study pack",
                                       size_bytes=2048, checksum="demo-" + code.lower(),
                                       items={"lessons": 4, "flashcards": 6, "practice_questions": 4}))
    if not db.execute(select(Notification.id).where(Notification.user_id == main_student.id)).first():
        notify(db, user_id=main_student.id, type="freshness", title="Databases & SQL needs refresh",
               body="Your last verified evidence is 128 days old (threshold 90). Take a short reassessment.",
               link="/app/freshness")
        notify(db, user_id=t1.id, type="cohort", title="Cohort heatmap is ready",
               body="SIH Demo Cohort 2026 has verified competency data.", link="/app/heatmap")
    db.flush()
    return {"users": 8, "students": 5, "trainers": 2, "courses": len(courses), "skills": len(skills),
            "job_roles": len(job_roles), "note": "SYNTHETIC DEVELOPMENT DEMO DATA"}


def main() -> None:
    parser = argparse.ArgumentParser(description="CAPACITY CONNECT development seed")
    parser.add_argument("--demo", action="store_true", help="seed synthetic demo data (development only)")
    parser.add_argument("--demo-if-empty", action="store_true", help="seed only when no users exist")
    parser.add_argument("--reset-demo", action="store_true", help="delete only is_demo rows before seeding")
    args = parser.parse_args()
    if settings.is_production:
        raise SystemExit("ERROR: demo seeding is forbidden when APP_ENV=production")
    db = SessionLocal()
    try:
        ensure_roles(db)
        if args.demo_if_empty and db.execute(select(User.id).limit(1)).first():
            print("Users already exist; skipping demo seed")
            db.commit()
            return
        if args.reset_demo:
            reset_demo(db)
            db.commit()
        if args.demo or args.demo_if_empty or args.reset_demo:
            result = seed(db)
            db.commit()
            print("Demo seed complete:", result)
        else:
            print("Nothing to do; pass --demo, --demo-if-empty or --reset-demo")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
