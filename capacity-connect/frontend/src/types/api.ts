export interface User {
  id: string; email: string; full_name: string; phone: string; locale: string;
  status: string; is_demo: boolean; roles: string[]; created_at: string | null;
}
export interface Tokens { access_token: string; refresh_token: string; token_type: string; expires_in: number; user: User }
export interface DemoAccount { role: string; label: string; email: string; password: string }
export interface DemoAccounts { enabled: boolean; accounts: DemoAccount[]; notice: string }
export interface RuntimeConfig { app_env: string; demo_enabled: boolean; llm_enabled: boolean; rag_mode: string; embedding_backend: string; languages: string[]; freshness_threshold_days: number }
export interface Course {
  id: string; code: string; title: string; description: string; level: string; status: string;
  estimated_hours: number; trainer_name: string | null; is_demo: boolean; module_count: number;
  enrollment_count: number; enrolled?: boolean; progress_pct?: number; created_at?: string | null;
}
export interface Lesson { id: string; title: string; summary: string; content: string; objectives: string[]; duration_minutes: number; order_index: number }
export interface CourseModule { id: string; title: string; description: string; order_index: number; estimated_minutes: number; lessons: Lesson[] }
export interface CourseDetail extends Course {
  modules: CourseModule[];
  resources: { id: string; title: string; type: string; mime_type: string; size_bytes: number; lesson_id: string | null }[];
  skill_mappings: { skill_id: string; skill_name: string; projected_gain: number; confidence: number; rationale: string }[];
  access_note?: string;
}
export interface Enrollment { id: string; course_id: string; course_title: string; course_code: string; status: string; progress_pct: number; enrolled_at: string | null }
export interface Assessment {
  id: string; title: string; description: string; type: string; course_id: string | null;
  course_title?: string | null; max_score: number; pass_score: number; max_attempts: number;
  adaptive_enabled: boolean; duration_minutes: number; is_demo: boolean;
}
export interface QuestionOption { id: string; label: string; is_correct?: boolean; order_index?: number }
export interface Question { id: string; prompt: string; type: string; difficulty: number; points: number; skill_id: string | null; options: QuestionOption[]; hint?: string; explanation?: string; order_index?: number }
export interface AssessmentDetail { id: string; title: string; description: string; type: string; course_id: string | null; pass_score: number; max_attempts: number; adaptive_enabled: boolean; config: Record<string, unknown>; questions: Question[]; rubric: Rubric | null; note: string }
export interface Rubric { id: string; assessment_id: string; name: string; description: string; max_score: number; criteria: RubricCriterion[] }
export interface RubricCriterion { id: string; name: string; description: string; max_score: number; weight: number; skill_id: string | null; order_index: number }
export interface Attempt { id: string; attempt_no: number; status: string; max_score: number; adaptive: boolean; next_question: Question | null; score?: number; percentage?: number; adaptive_state?: AdaptiveState }
export interface AdaptiveState { current_difficulty: number; difficulty_history: { step: number; percentage: number; from: number; to: number; rule: string }[]; seen_question_ids: string[]; covered_skill_ids: string[]; rule_config: Record<string, unknown>; hint_count: number }
export interface SkillTwinSkill { skill_id: string; skill_name: string; verified_score: number; target_score: number; level: string; evidence_count: number; eligible: boolean; last_verified_at: string | null; freshness: { needs_refresh: boolean; days_since: number | null; status: string } }
export interface SkillTwin { student_id: string; student_name: string; skills: SkillTwinSkill[]; summary: { verified_competencies: number; total_evidence: number; average_verified_score: number; needs_refresh: number }; target_role: { id: string; title: string } | null; readiness_percentage: number; scoring_formula: string; verified_only: boolean }
export interface RadarAxis { skill_id: string; skill: string; current: number; target: number; level: string; evidence_count: number }
export interface Evidence { id: string; skill_id: string; skill_name: string; source_type: string; source_id: string; score: number; max_score: number; summary: string; status: string; verified_at: string | null; is_public: boolean }
export interface HistoryPoint { id: string; skill_id: string; skill_name: string; score: number; evidence_count: number; note: string; recorded_at: string | null }
export interface Gap { skill_id: string; skill_name: string; current_score: number; target_score: number; gap: number; weight: number; priority: number; status: string; evidence_count: number; eligible: boolean; explanation: string; recommended_improvement: string }
export interface JobRole { id: string; title: string; description: string; requirements: { skill_id: string; skill_name: string; required_score: number; weight: number }[] }
export interface Readiness { selected: boolean; job_role?: { id: string; title: string }; readiness_percentage?: number; formula?: string; breakdown?: { skill_id: string; skill_name: string; required_score: number; weight: number; verified_score: number; evidence_count: number; eligible: boolean; attainment: number; contribution: number; explanation: string }[]; missing_skills?: string[]; strong_skills?: string[]; priority_improvements?: { skill_name: string; impact: number; explanation: string }[]; last_calculated_at?: string; verified_only?: boolean; message?: string }
export interface Recommendation { id?: string; kind: string; title: string; explanation: string; priority: number; skill_id: string | null; course_id: string | null; assessment_id: string | null }
export interface LearningPath { id: string; title: string; rationale: string; generated_at: string | null; items: { course_id: string | null; course_title: string | null; skill_id: string | null; order_index: number; reason: string; status: string }[] }
export interface SimulationResult { id?: string; name?: string; baseline_readiness: number; projected_readiness: number; readiness_delta: number; current: unknown[]; projected: unknown[]; skill_projections: { skill_id: string; skill_name: string; current_score: number; projected_score: number; projected_delta: number }[]; assumptions: { skill_name: string; course_title: string; declared_gain: number; confidence: number; applied_gain: number; formula: string }[]; disclaimer: string; persisted: boolean; evidence_created: number }
export interface SimulationCatalogueItem { course_id: string; title: string; modules: { id: string; title: string }[]; assessments: { id: string; title: string; type: string }[]; skill_mappings: { skill_id: string; skill_name: string; projected_gain: number; confidence: number; rationale: string }[] }
export interface DoubtResponse { answer: string; status: string; mode: string; message: string; citations: { document_id: string; document_title: string; page: number; excerpt: string; score: number }[]; conversation_id: string }
export interface Submission { id: string; title: string; description: string; file_name: string; course_id: string | null; assessment_id: string; student_id: string; status: string; final_score: number | null; feedback: string; submitted_at: string | null; evaluated_at: string | null }
export interface HeatmapRow { student_id: string; student_name: string; average_score: number; cells: { skill_id: string; skill_name: string; score: number; evidence_count: number; freshness: boolean; status: string }[] }
export interface Heatmap { cohort_id: string | null; course_id: string | null; columns: { skill_id: string; skill_name: string }[]; rows: HeatmapRow[]; legend: Record<string, string> }
export interface NotificationItem { id: string; type: string; title: string; body: string; link: string; is_read: boolean; created_at: string | null }
export interface Certificate { id: string; code: string; title: string; course_title?: string | null; status: string; issued_at: string | null }
export interface PortfolioView { published?: boolean; id?: string; slug?: string; display_name?: string; is_active?: boolean; consent_at?: string | null; settings?: Record<string, boolean>; public_url?: string | null; items?: { id: string; item_type: string; ref_id: string; title: string; summary: string; is_approved: boolean }[]; message?: string }
export interface PublicPortfolio { display_name: string; consent_at: string | null; verified_skills: { skill_id: string; skill_name: string; summary: string }[]; top_projects: { title: string; summary: string }[]; certificates: { title: string; summary: string }[]; evidence_summaries: { title: string; summary: string }[]; target_role_readiness: { role_title: string; readiness_percentage: number } | null; radar: { skill: string; summary: string }[]; notice: string }
export interface FreshnessItem { skill_id: string; skill_name: string; last_verified_at: string | null; days_since: number | null; needs_refresh: boolean; status: string; policy: string; recommendation: string; recommended_assessment_id: string | null; verified_score: number }
export interface DocumentItem { id: string; title: string; filename: string; mime_type: string; size_bytes: number; page_count: number; status: string; created_at: string | null }
export interface ContentDraft { id: string; kind: string; status: string; course_id: string; payload: { items: Record<string, unknown>[]; warning?: string }; sources: { document_title: string; page: number; excerpt: string }[]; is_ai_generated: boolean; created_at: string | null }
export interface OfflinePack { id: string; course_id: string; course_title: string; version: number; title: string; size_bytes: number; checksum: string; status: string; last_synced_at: string | null; generated_at: string | null; is_latest: boolean }
export interface BadgeItem { code: string; name: string; description?: string; awarded_at: string | null }
export interface Gamification { badges: BadgeItem[]; streak: { current: number; longest: number; qualified_days: string[] }; verified_evidence_count: number; milestones: { name: string; reached: boolean; target: number }[]; policy: string }
export interface Analytics { total_students: number; total_trainers: number; pending_trainer_applications: number; active_courses: number; enrollments: number; completed_enrollments: number; assessment_attempts: number; average_assessment_percentage: number; verified_evidence_items: number; competency_distribution: Record<string, number>; role_readiness_distribution: Record<string, number>; cohorts: number; certificates: number; intervention_flags: number; notifications: number; source: string }
export interface ListResponse<T> { items: T[]; total?: number; limit?: number; offset?: number }
