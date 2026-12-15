import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from '@/features/auth/AuthPages';
import {
  LandingPage, FeaturesPage, HowItWorksPage, AboutPage, ContactPage,
  CertificateVerifyPage, PublicPortfolioPage, NotFoundPage,
} from '@/features/public/PublicPages';
import { DashboardPage, ProfilePage } from '@/features/student/Dashboard';
import { CoursesPage, CourseDetailPage, EnrollmentsPage, DocumentsPage } from '@/features/courses/CoursePages';
import { AssessmentsPage, AssessmentDetailPage, AttemptPage } from '@/features/assessments/AssessmentPages';
import { SkillTwinPage, GapsPage, ReadinessPage, RecommendationsPage } from '@/features/skill-twin/IntelligencePages';
import { WhatIfPage, FreshnessPage, DoubtAssistantPage } from '@/features/recommendations/AdvancedLearningPages';
import {
  TrainerHomePage, SubmissionsPage, HeatmapPage, ContentDraftsPage, MatchingPage, InterventionsPage,
} from '@/features/trainer/TrainerPages';
import {
  AdminAnalyticsPage, AdminUsersPage, CompetenciesPage, AuditLogsPage, AIOperationsPage, SettingsPage,
} from '@/features/admin/AdminPages';
import {
  PortfolioPage, CertificatesPage, GamificationPage, OfflinePacksPage, NotificationsPage,
} from '@/features/portfolio/EngagementPages';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="verify-certificate" element={<CertificateVerifyPage />} />
        <Route path="portfolio/:slug" element={<PublicPortfolioPage />} />
      </Route>
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />
      <Route path="reset-password" element={<ResetPasswordPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:id" element={<CourseDetailPage />} />
          <Route path="enrollments" element={<EnrollmentsPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="assessments" element={<AssessmentsPage />} />
          <Route path="assessments/:id" element={<AssessmentDetailPage />} />
          <Route path="assessment-attempts/:id" element={<AttemptPage />} />
          <Route path="skill-twin" element={<SkillTwinPage />} />
          <Route path="gaps" element={<GapsPage />} />
          <Route path="role-readiness" element={<ReadinessPage />} />
          <Route path="recommendations" element={<RecommendationsPage />} />
          <Route path="what-if" element={<WhatIfPage />} />
          <Route path="freshness" element={<FreshnessPage />} />
          <Route path="doubt-assistant" element={<DoubtAssistantPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="certificates" element={<CertificatesPage />} />
          <Route path="gamification" element={<GamificationPage />} />
          <Route path="offline-packs" element={<OfflinePacksPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['trainer', 'admin']} />}>
        <Route path="app" element={<AppShell />}>
          <Route path="trainer" element={<TrainerHomePage />} />
          <Route path="submissions" element={<SubmissionsPage />} />
          <Route path="heatmap" element={<HeatmapPage />} />
          <Route path="content-drafts" element={<ContentDraftsPage />} />
          <Route path="matching" element={<MatchingPage />} />
          <Route path="interventions" element={<InterventionsPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="app" element={<AppShell />}>
          <Route path="admin" element={<AdminAnalyticsPage />} />
          <Route path="admin/users" element={<AdminUsersPage />} />
          <Route path="admin/competencies" element={<CompetenciesPage />} />
          <Route path="admin/audit" element={<AuditLogsPage />} />
          <Route path="admin/ai-operations" element={<AIOperationsPage />} />
          <Route path="admin/settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
