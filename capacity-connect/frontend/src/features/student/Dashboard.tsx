import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Award, BookOpen, BrainCircuit, FileBadge, Gauge, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Loading, PageHeader, Progress, StatCard } from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { downloadFile } from '@/services/api';
import { shortDate } from '@/utils/format';
import { useAuth } from '@/features/auth/AuthContext';
import { useLanguage } from '@/hooks/useLanguage';

export function DashboardPage() {
  const { t } = useTranslation();
  const { locale } = useLanguage();
  const { user } = useAuth();
  const twin = useQuery({ queryKey: ['skill-twin'], queryFn: endpoints.skillTwin });
  const readiness = useQuery({ queryKey: ['readiness'], queryFn: endpoints.readiness });
  const enrollments = useQuery({ queryKey: ['enrollments'], queryFn: endpoints.enrollments });
  const evidence = useQuery({ queryKey: ['evidence'], queryFn: endpoints.evidence });
  const gaps = useQuery({ queryKey: ['gaps'], queryFn: endpoints.gaps });
  if (twin.isLoading) return <Loading label={t('loading')} />;
  const d = twin.data;
  return (
    <div>
      <PageHeader title={`${t('dashboard_hello')}, ${user?.full_name?.split(' ')[0] || ''}`} subtitle={t('dashboard_subtitle')}
        action={<Button variant="outline" onClick={async () => {
          try { await downloadFile('/skill-passport/me/pdf', 'skill-passport.pdf'); toast.success(t('success')); }
          catch (e) { toast.error((e as Error).message); }
        }}><FileBadge className="h-4 w-4" />{t('nav_passport')}</Button>} />
      {user?.is_demo && <div className="mb-5"><Badge tone="warning">{t('demoBadge')}</Badge> <span className="ml-2 text-xs text-slate-500">{t('syntheticNote')}</span></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('stat_verifiedSkills')} value={d?.summary.verified_competencies ?? 0} icon={<BrainCircuit className="h-5 w-5" />} />
        <StatCard label={t('stat_evidence')} value={d?.summary.total_evidence ?? 0} icon={<Award className="h-5 w-5" />} tone="success" />
        <StatCard label={t('stat_readiness')} value={`${readiness.data?.readiness_percentage ?? d?.readiness_percentage ?? 0}%`} icon={<Gauge className="h-5 w-5" />} tone="info" />
        <StatCard label={t('stat_courses')} value={enrollments.data?.items.filter((e) => e.status === 'active').length ?? 0} icon={<BookOpen className="h-5 w-5" />} tone="warning" />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardHeader title={t('dashboard_gaps')} subtitle={t('gaps_subtitle')} action={<Link to="/app/gaps"><Button size="sm" variant="ghost">{t('view')}</Button></Link>} />
          <CardBody className="space-y-3">
            {gaps.data?.gaps.filter((g) => g.status !== 'met').slice(0, 4).map((g) => (
              <div key={g.skill_id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex items-center justify-between gap-2"><p className="font-medium text-slate-800">{g.skill_name}</p><Badge tone={g.status === 'no_verified_evidence' ? 'danger' : 'warning'}>{g.gap} {t('points')}</Badge></div>
                <p className="mt-1 text-xs text-slate-500">{g.explanation}</p>
                <div className="mt-2"><Progress value={Math.min(100, g.current_score)} /></div>
              </div>
            ))}
            {!gaps.data?.gaps.some((g) => g.status !== 'met') && <EmptyState title={t('noData')} />}
          </CardBody></Card>
        <Card><CardHeader title={t('dashboard_quickActions')} />
          <CardBody className="grid gap-2">
            {[['/app/role-readiness', 'nav_readiness'], ['/app/assessments', 'nav_assessments'], ['/app/courses', 'nav_courses'], ['/app/what-if', 'nav_whatIf'], ['/app/portfolio', 'nav_portfolio']].map(([to, k]) => (
              <Link key={to} to={to}><Button variant="outline" className="w-full justify-start">{t(k)}</Button></Link>
            ))}
          </CardBody></Card>
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card><CardHeader title={t('dashboard_recentEvidence')} action={<Link to="/app/skill-twin"><Button size="sm" variant="ghost">{t('view')}</Button></Link>} />
          <CardBody className="space-y-2">
            {evidence.data?.items.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 text-sm last:border-0">
                <div><p className="font-medium text-slate-700">{e.skill_name}</p><p className="text-xs text-slate-500">{e.source_type} · {shortDate(e.verified_at)}</p></div>
                <Badge tone="success">{new Intl.NumberFormat(locale).format(e.score)}/{e.max_score}</Badge>
              </div>
            ))}
            {!evidence.data?.items.length && <EmptyState title={t('noData')} />}
          </CardBody></Card>
        <Card><CardHeader title={t('courses_progress')} action={<Link to="/app/courses"><Button size="sm" variant="ghost">{t('view')}</Button></Link>} />
          <CardBody className="space-y-3">
            {enrollments.data?.items.slice(0, 5).map((e) => (
              <div key={e.id}><div className="mb-1 flex justify-between text-sm"><span className="font-medium">{e.course_title}</span><span className="text-slate-500">{e.progress_pct}%</span></div><Progress value={e.progress_pct} /></div>
            ))}
            {!enrollments.data?.items.length && <EmptyState title={t('noData')} />}
          </CardBody></Card>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();
  const { language, languages, change } = useLanguage();
  const [name, setName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  return (
    <div>
      <PageHeader title={t('profile_title')} subtitle={t('tagline')} />
      <div className="grid gap-5 md:grid-cols-2">
        <Card><CardBody className="space-y-4">
          <h2 className="font-semibold">{t('profile_title')}</h2>
          <label className="block text-sm"><span className="text-slate-600">{t('fullName')}</span><input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block text-sm"><span className="text-slate-600">{t('phone')}</span><input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          <label className="block text-sm"><span className="text-slate-600">{t('name')}</span><input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={user?.full_name || ''} /></label>
          <label className="block text-sm"><span className="text-slate-600">{t('description')}</span><textarea className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" value={bio} onChange={(e) => setBio(e.target.value)} /></label>
          <Button disabled={saving} onClick={async () => {
            setSaving(true);
            try { await endpoints.updateMe({ full_name: name, phone, display_name: displayName || undefined, bio: bio || undefined }); await refreshUser(); toast.success(t('profile_saved')); }
            catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
          }}>{t('save')}</Button>
        </CardBody></Card>
        <Card><CardBody className="space-y-4">
          <h2 className="font-semibold">{t('settings')}</h2>
          <div><p className="text-sm text-slate-500">{t('email')}</p><p className="font-medium">{user?.email}</p></div>
          <div><p className="text-sm text-slate-500">{t('role')}</p><div className="mt-1 flex gap-2">{user?.roles.map((r) => <Badge key={r} tone="brand">{r}</Badge>)}</div></div>
          <div><p className="text-sm text-slate-500">{t('status')}</p><p className="font-medium">{user?.status}</p></div>
          <label className="block text-sm"><span className="text-slate-600">{t('language')}</span>
            <select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" value={language} onChange={(e) => change(e.target.value)}>{languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
          </label>
          <div className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4" />{t('common_verifiedOnly')}</div>
        </CardBody></Card>
      </div>
    </div>
  );
}
