import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpen, BrainCircuit, FileBadge, RefreshCw, Sparkles, Target } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, EmptyState, Loading, PageHeader,
  Progress, Select, StatCard, Table, Td, Tr,
} from '@/components/ui';
import { RadarChartView, ReadinessGauge, ScoreHistoryChart } from '@/components/charts';
import { endpoints } from '@/services/endpoints';
import { downloadFile } from '@/services/api';
import { shortDate } from '@/utils/format';

export function SkillTwinPage() {
  const { t } = useTranslation();
  const twin = useQuery({ queryKey: ['skill-twin'], queryFn: endpoints.skillTwin });
  const radar = useQuery({ queryKey: ['radar'], queryFn: endpoints.radar });
  const history = useQuery({ queryKey: ['history'], queryFn: endpoints.historyPoints });
  const evidence = useQuery({ queryKey: ['evidence'], queryFn: endpoints.evidence });
  if (twin.isLoading) return <Loading label={t('loading')} />;
  const d = twin.data;
  return (
    <div>
      <PageHeader title={t('twin_title')} subtitle={t('twin_subtitle')} action={<Button variant="outline" onClick={async () => {
        try { await downloadFile('/skill-passport/me/pdf', 'skill-passport.pdf'); toast.success(t('success')); }
        catch (e) { toast.error((e as Error).message); }
      }}><FileBadge className="h-4 w-4" />{t('twin_passport')}</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('stat_verifiedSkills')} value={d?.summary.verified_competencies ?? 0} icon={<BrainCircuit className="h-5 w-5" />} />
        <StatCard label={t('stat_evidence')} value={d?.summary.total_evidence ?? 0} icon={<FileBadge className="h-5 w-5" />} tone="success" />
        <StatCard label={t('stat_readiness')} value={`${d?.readiness_percentage ?? 0}%`} icon={<Target className="h-5 w-5" />} tone="info" />
        <StatCard label={t('twin_needsRefresh')} value={d?.summary.needs_refresh ?? 0} icon={<RefreshCw className="h-5 w-5" />} tone="warning" />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card><CardHeader title={t('twin_radar')} subtitle={t('common_verifiedOnly')} /><CardBody><RadarChartView axes={radar.data?.axes || []} /></CardBody></Card>
        <Card><CardHeader title={t('twin_history')} /><CardBody><ScoreHistoryChart points={history.data?.items || []} /></CardBody></Card>
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card><CardHeader title={t('stat_verifiedSkills')} /><CardBody className="space-y-3">
          {d?.skills.map((s) => (
            <div key={s.skill_id} className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center justify-between gap-2"><p className="font-medium">{s.skill_name}</p><Badge tone={s.freshness.needs_refresh ? 'warning' : s.eligible ? 'success' : 'neutral'}>{s.freshness.needs_refresh ? t('twin_needsRefresh') : s.level}</Badge></div>
              <div className="mt-2"><Progress value={s.verified_score} /></div>
              <p className="mt-1 text-xs text-slate-500">{s.verified_score}/{s.target_score} · {t('twin_evidenceCount')}: {s.evidence_count} · {t('freshness_last')}: {shortDate(s.last_verified_at)}</p>
            </div>
          ))}
          {!d?.skills.length && <EmptyState title={t('twin_noSkills')} />}
        </CardBody></Card>
        <Card><CardHeader title={t('twin_evidenceTimeline')} /><CardBody><Table headers={[t('name'), t('score'), t('source'), t('date')]}>
          {evidence.data?.items.map((e) => <Tr key={e.id}><Td>{e.skill_name}</Td><Td>{e.score}/{e.max_score}</Td><Td><Badge>{e.source_type}</Badge></Td><Td>{shortDate(e.verified_at)}</Td></Tr>)}
          {!evidence.data?.items.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
        </Table></CardBody></Card>
      </div>
      <Card className="mt-6"><CardBody className="text-sm text-slate-600"><p className="font-semibold">{t('twin_scoring')}</p><p className="mt-1">{d?.scoring_formula}</p><p className="mt-1">{t('common_verifiedOnly')}</p></CardBody></Card>
    </div>
  );
}

export function GapsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['gaps'], queryFn: endpoints.gaps });
  const analyze = useMutation({ mutationFn: endpoints.analyzeGaps, onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['gaps'] }); }, onError: (e) => toast.error((e as Error).message) });
  return <div>
    <PageHeader title={t('gaps_title')} subtitle={t('gaps_subtitle')} action={<Button variant="outline" onClick={() => analyze.mutate()} disabled={analyze.isPending}><RefreshCw className="h-4 w-4" />{t('gaps_analyze')}</Button>} />
    {!data?.target_role && <Card className="mb-5"><CardBody className="flex items-center justify-between gap-3"><p className="text-sm text-slate-600">{t('gaps_noRole')}</p><Link to="/app/role-readiness"><Button size="sm">{t('readiness_select')}</Button></Link></CardBody></Card>}
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><p className="mb-3 text-xs text-slate-500">{data?.formula}</p>
      <Table headers={[t('name'), t('current'), t('target'), t('gap'), t('priority'), t('explanation'), t('gaps_improvement')]}>
        {data?.gaps.map((g) => <Tr key={g.skill_id}><Td className="font-medium">{g.skill_name}</Td><Td>{g.current_score}</Td><Td>{g.target_score}</Td><Td><Badge tone={g.gap > 0 ? 'warning' : 'success'}>{g.gap}</Badge></Td><Td>{g.priority}</Td><Td className="max-w-md text-xs">{g.explanation}</Td><Td className="text-xs">{g.recommended_improvement}</Td></Tr>)}
        {!data?.gaps.length && <Tr><Td colSpan={7}>{t('noData')}</Td></Tr>}
      </Table></CardBody></Card>}
  </div>;
}

export function ReadinessPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const roles = useQuery({ queryKey: ['job-roles'], queryFn: endpoints.jobRoles });
  const { data, isLoading } = useQuery({ queryKey: ['readiness'], queryFn: endpoints.readiness });
  const [selected, setSelected] = useState('');
  const save = useMutation({
    mutationFn: () => endpoints.setTargetRole(selected || roles.data?.items[0]?.id || ''),
    onSuccess: () => { toast.success(t('readiness_saved')); void qc.invalidateQueries({ queryKey: ['readiness'] }); void qc.invalidateQueries({ queryKey: ['gaps'] }); void qc.invalidateQueries({ queryKey: ['skill-twin'] }); void qc.invalidateQueries({ queryKey: ['recommendations'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  if (isLoading) return <Loading label={t('loading')} />;
  return <div>
    <PageHeader title={t('readiness_title')} subtitle={t('readiness_subtitle')} action={<Badge tone="brand">{t('readiness_verifiedOnly')}</Badge>} />
    <Card className="mb-5"><CardBody className="flex flex-wrap items-end gap-3">
      <label className="min-w-[260px] flex-1"><span className="text-sm font-medium text-slate-700">{t('readiness_select')}</span>
        <Select className="mt-1" value={selected || data?.job_role?.id || ''} onChange={(e) => setSelected(e.target.value)}>
          {roles.data?.items.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.requirements.length} {t('nav_competencies')})</option>)}
        </Select></label>
      <Button onClick={() => save.mutate()} disabled={save.isPending || !roles.data?.items.length}>{t('readiness_save')}</Button>
    </CardBody></Card>
    {!data?.selected ? <EmptyState title={t('readiness_noRole')} hint={t('dashboard_noRole')} /> : <div className="grid gap-5 lg:grid-cols-3">
      <Card><CardBody className="flex flex-col items-center gap-4"><ReadinessGauge value={data.readiness_percentage || 0} />
        <p className="text-sm text-slate-500">{t('readiness_formula')}: {data.formula}</p><p className="text-xs text-slate-400">{t('lastUpdated')}: {shortDate(data.last_calculated_at)}</p></CardBody></Card>
      <Card className="lg:col-span-2"><CardHeader title={t('readiness_breakdown')} /><CardBody><Table headers={[t('name'), t('score'), t('weight'), t('details'), t('status')]}>
        {data.breakdown?.map((b) => <Tr key={b.skill_id}><Td className="font-medium">{b.skill_name}</Td><Td>{b.verified_score}/{b.required_score}</Td><Td>{b.weight}</Td><Td className="text-xs">{b.explanation}</Td><Td><Badge tone={b.eligible ? 'success' : 'danger'}>{b.eligible ? t('verified') : t('notVerified')}</Badge></Td></Tr>)}
      </Table></CardBody></Card>
      <Card><CardBody><h3 className="font-semibold">{t('readiness_missing')}</h3><div className="mt-2 flex flex-wrap gap-2">{data.missing_skills?.map((s) => <Badge key={s} tone="danger">{s}</Badge>)}{!data.missing_skills?.length && <span className="text-sm text-slate-500">{t('none')}</span>}</div></CardBody></Card>
      <Card><CardBody><h3 className="font-semibold">{t('readiness_strong')}</h3><div className="mt-2 flex flex-wrap gap-2">{data.strong_skills?.map((s) => <Badge key={s} tone="success">{s}</Badge>)}{!data.strong_skills?.length && <span className="text-sm text-slate-500">{t('none')}</span>}</div></CardBody></Card>
      <Card><CardBody><h3 className="font-semibold">{t('readiness_priority')}</h3><ol className="mt-2 space-y-1 text-sm text-slate-600">{data.priority_improvements?.slice(0, 5).map((p) => <li key={p.skill_name}>{p.skill_name} — impact {p.impact}</li>)}</ol></CardBody></Card>
    </div>}
  </div>;
}

export function RecommendationsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['recommendations'], queryFn: endpoints.recommendations });
  const paths = useQuery({ queryKey: ['learning-paths'], queryFn: endpoints.learningPaths });
  const refresh = useMutation({ mutationFn: endpoints.refreshRecommendations, onSuccess: () => { toast.success(t('recommendations_refreshed')); void qc.invalidateQueries({ queryKey: ['recommendations'] }); void qc.invalidateQueries({ queryKey: ['learning-paths'] }); void qc.invalidateQueries({ queryKey: ['notifications'] }); }, onError: (e) => toast.error((e as Error).message) });
  return <div>
    <PageHeader title={t('recommendations_title')} subtitle={t('recommendations_subtitle')} action={<Button onClick={() => refresh.mutate()} disabled={refresh.isPending}><Sparkles className="h-4 w-4" />{t('recommendations_refresh')}</Button>} />
    {data && <p className="mb-4 text-xs text-slate-500">{t('source')}: {data.source} · {t('common_verifiedOnly')}</p>}
    {isLoading ? <Loading label={t('loading')} /> : !data?.items.length ? <EmptyState title={t('noData')} hint={t('dashboard_noRole')} /> : <div className="grid gap-4 md:grid-cols-2">
      {data?.items.map((r, i) => <Card key={`${r.title}-${i}`}><CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-2"><h2 className="font-semibold">{r.title}</h2><Badge tone="brand">{r.kind}</Badge></div>
        <p className="text-sm text-slate-600">{r.explanation}</p><p className="text-xs text-slate-400">{t('priority')}: {r.priority}</p>
        <div className="flex gap-2">{r.course_id && <Link to={`/app/courses/${r.course_id}`}><Button size="sm" variant="outline"><BookOpen className="h-3 w-3" />{t('recommendations_openCourse')}</Button></Link>}
          {r.assessment_id && <Link to={`/app/assessments/${r.assessment_id}`}><Button size="sm" variant="outline">{t('recommendations_openAssessment')}</Button></Link>}</div>
      </CardBody></Card>)}
    </div>}
    <Card className="mt-6"><CardHeader title={t('recommendations_path')} /><CardBody className="space-y-3">
      {paths.data?.items.map((p) => <div key={p.id}><p className="font-medium">{p.title}</p><p className="text-xs text-slate-500">{p.rationale}</p>
        <ol className="mt-2 space-y-1 text-sm text-slate-600">{p.items.map((i, n) => <li key={`${i.course_id}-${n}`}>{n + 1}. {i.course_title} — {i.reason}</li>)}</ol></div>)}
      {!paths.data?.items.length && <EmptyState title={t('noData')} />}
    </CardBody></Card>
  </div>;
}
