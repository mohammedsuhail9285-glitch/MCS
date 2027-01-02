"""All SQLAlchemy models. Importing this module registers every table on Base.metadata."""
from app.models.identity import *  # noqa: F401,F403
from app.models.competency import *  # noqa: F401,F403
from app.models.learning import *  # noqa: F401,F403
from app.models.assessment import *  # noqa: F401,F403
from app.models.intelligence import *  # noqa: F401,F403
from app.models.engagement import *  # noqa: F401,F403

from app.models.identity import (  # noqa: F401
    AuditLog, Cohort, CohortMember, Institution, PasswordResetToken, RefreshToken,
    Role, StudentProfile, SystemSetting, TrainerApplication, TrainerExpertise,
    TrainerProfile, User, UserRole,
)
from app.models.competency import (  # noqa: F401
    CompetencyFramework, CompetencyRequirement, CourseSkillMapping, JobRole, Skill, SkillCategory,
)
from app.models.learning import (  # noqa: F401
    Course, CourseModule, Enrollment, LearningResource, Lesson, LessonProgress,
)
from app.models.assessment import (  # noqa: F401
    AdaptiveAssessmentSession, Assessment, AssessmentAttempt, AssessmentResponse,
    AssessmentResult, GradingRubric, PracticalSubmission, Question, QuestionOption,
    RubricCriterion, RubricCriterionScore, RubricEvaluation,
)
from app.models.intelligence import (  # noqa: F401
    AIContentDraft, AIOperation, DoubtConversation, DoubtMessage, Document,
    DocumentChunk, DocumentEmbedding, EarlyInterventionFlag, LearningPath,
    LearningPathItem, Recommendation, RoleReadinessSnapshot, SimulationSession, SkillEvidence, SkillFreshness,
    SkillScoreHistory, TrainerAssignment, TrainerMatchingRequest, UserSkill,
)
from app.models.engagement import (  # noqa: F401
    Badge, Certificate, LearningStreak, Notification, OfflinePackMetadata,
    PortfolioItem, PublicPortfolio, UserBadge,
)
