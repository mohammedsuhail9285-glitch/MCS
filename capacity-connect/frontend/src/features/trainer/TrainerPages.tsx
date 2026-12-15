import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Activity, CheckCircle2, Download, FileText, RefreshCw, ShieldCheck, Sparkles, Users } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Loading,
  PageHeader, Select, StatCard, Table, Td, Textarea, Tr,
} from '@/components/ui';
import { HeatmapGrid } from '@/components/charts';
import { endpoints } from '@/services/endpoints';
import { downloadFile } from '@/services/api';
import { shortDate } from '@/utils/format';
import type { Rubric, Submission } from '@/types/api';

export function TrainerHomePage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['trainer-dashboard'], queryFn: endpoints.trainerDashboard });
  if (isLoading) return <Loading label={t('loading')} />;
  return <div>
    <PageHeader title={t('nav_trainerHome')} subtitle={String(data?.source || '')} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={t('courses_title')} value={data?.courses_owned ?? 0} icon={<FileText className="h-5 w-5" />} />
      <StatCard label={t('student')} value={data?.learners ?? 0} icon={<Users className="h-5 w-5" />} tone="info" />
      <StatCard label={t('nav_submissions')} value={data?.pending_submissions ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} tone="warning" />
      <StatCard label={t('nav_interventions')} value={data?.open_interventions ?? 0} icon={<Activity className="h-5 w-5" />} tone="success" />
    </div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[['/app/submissions', 'nav_submissions'], ['/app/heatmap', 'nav_heatmap'], ['/app/content-drafts', 'nav_drafts'], ['/app/matching', 'nav_matching'], ['/app/interventions', 'nav_interventions'], ['/app/courses', 'nav_courses']].map(([to, k]) => <Link key={to} to={to}><Button variant="outline" className="w-full justify-start">{t(k)}</Button></Link>)}
    </div>
  </div>;
}

export function SubmissionsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['submissions'], queryFn: () => endpoints.submissions() });
  const [openId, setOpenId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState('');
  const assessmentId = data?.items.find((s) => s.id === openId)?.assessment_id || '';
  const rubric = useQuery({ queryKey: ['assessment', assessmentId], queryFn: () => endpoints.assessment(assessmentId), enabled: !!assessmentId, retry: false });
  const evaluate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'draft' | 'final' }) => endpoints.evaluate(id, {
      status, feedback, scores: Object.entries(scores).map(([criterion_id, score]) => ({ criterion_id, score, feedback: '' })),
    }),
    onSuccess: (r) => { toast.success(r.message || t('submissions_evaluated')); void qc.invalidateQueries({ queryKey: ['submissions'] }); void qc.invalidateQueries({ queryKey: ['skill-twin'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const r: Rubric | null | undefined = rubric.data?.rubric;
  return <div>
    <PageHeader title={t('submissions_title')} subtitle={t('submissions_subtitle')} />
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('title'), t('student'), t('status'), t('score'), t('date'), t('actions')]}>
      {data?.items.map((s: Submission) => <Tr key={s.id}>
        <Td><button className="font-medium hover:underline" onClick={() => { setOpenId(openId === s.id ? null : s.id); setScores({}); setFeedback(s.feedback || ''); }}>{s.title}</button><p className="text-xs text-slate-500">{s.file_name}</p></Td>
        <Td className="font-mono text-xs">{s.student_id.slice(0, 8)}</Td><Td><Badge tone={s.status === 'evaluated' ? 'success' : 'warning'}>{s.status}</Badge></Td><Td>{s.final_score ?? '—'}</Td><Td>{shortDate(s.submitted_at)}</Td>
        <Td><div className="flex gap-2"><Button size="sm" variant="outline" onClick={async () => { try { await downloadFile(`/submissions/${s.id}/file`, s.file_name); } catch (e) { toast.error((e as Error).message); } }}><Download className="h-3 w-3" /></Button>
          <Button size="sm" onClick={() => { setOpenId(s.id); setScores({}); setFeedback(s.feedback || ''); }}>{t('submissions_evaluate')}</Button></div></Td>
      </Tr>)}
      {!data?.items.length && <Tr><Td colSpan={6}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}
    {openId && <Card className="mt-5"><CardHeader title={t('submissions_evaluate')} subtitle={t('common_verifiedOnly')} /><CardBody className="space-y-3">
      {!r && <EmptyState title={t('submissions_noRubric')} />}
      {r?.criteria.map((c) => <Field key={c.id} label={`${c.name} (0–${c.max_score})`} hint={c.description}><Input type="number" min={0} max={c.max_score} value={scores[c.id] ?? 0} onChange={(e) => setScores({ ...scores, [c.id]: Number(e.target.value) })} /></Field>)}
      <Field label={t('submissions_feedback')}><Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
      <div className="flex gap-2"><Button variant="outline" disabled={!r} onClick={() => evaluate.mutate({ id: openId, status: 'draft' })}>{t('submissions_saveDraft')}</Button>
        <Button disabled={!r} onClick={() => evaluate.mutate({ id: openId, status: 'final' })}>{t('submissions_finalise')}</Button></div>
      <p className="text-xs text-slate-500">{t('submissions_draftSaved')} · {t('submissions_evaluated')}</p>
    </CardBody></Card>}
  </div>;
}

export function HeatmapPage() {
  const { t } = useTranslation();
  const cohorts = useQuery({ queryKey: ['cohorts'], queryFn: endpoints.cohorts });
  const skills = useQuery({ queryKey: ['skills'], queryFn: endpoints.skills });
  const [cohortId, setCohortId] = useState('');
  const [skillId, setSkillId] = useState('');
  const [sort, setSort] = useState('score_desc');
  const params = { skill_id: skillId || undefined, sort };
  const { data, isLoading } = useQuery({ queryKey: ['heatmap', cohortId, skillId, sort], queryFn: () => cohortId ? endpoints.heatmap(cohortId, params) : endpoints.heatmapAll(params), retry: false });
  return <div>
    <PageHeader title={t('heatmap_title')} subtitle={t('heatmap_subtitle')} action={<Button variant="outline" onClick={async () => {
      try { await downloadFile(`/trainer/heatmap/export${cohortId ? `?cohort_id=${cohortId}` : ''}`, 'cohort-heatmap.csv'); } catch (e) { toast.error((e as Error).message); }
    }}><Download className="h-4 w-4" />{t('heatmap_export')}</Button>} />
    <Card className="mb-5"><CardBody className="grid gap-3 md:grid-cols-3">
      <Field label={t('heatmap_title')}><Select value={cohortId} onChange={(e) => setCohortId(e.target.value)}><option value="">{t('all')}</option>{cohorts.data?.items.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.member_count})</option>)}</Select></Field>
      <Field label={t('heatmap_filter')}><Select value={skillId} onChange={(e) => setSkillId(e.target.value)}><option value="">{t('all')}</option>{skills.data?.items.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
      <Field label={t('heatmap_sort')}><Select value={sort} onChange={(e) => setSort(e.target.value)}><option value="score_desc">score ↓</option><option value="score_asc">score ↑</option><option value="name">name</option></Select></Field>
    </CardBody></Card>
    {isLoading ? <Loading label={t('loading')} /> : !data?.rows.length ? <EmptyState title={t('noData')} /> : <Card><CardBody className="space-y-3">
      <HeatmapGrid data={data} />
      <p className="text-xs text-slate-500">{t('heatmap_legend')}: {Object.entries(data.legend).map(([k, v]) => `${k} = ${v}`).join(' · ')}</p>
    </CardBody></Card>}
  </div>;
}

export function ContentDraftsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => endpoints.courses() });
  const [courseId, setCourseId] = useState('');
  const [kind, setKind] = useState('mcq');
  const [topic, setTopic] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['drafts', courseId], queryFn: () => endpoints.drafts(courseId || undefined) });
  const create = useMutation({ mutationFn: () => endpoints.createDraft({ course_id: courseId, kind, topic }), onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['drafts'] }); }, onError: (e) => toast.error((e as Error).message) });
  const act = useMutation({ mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) => action === 'approve' ? endpoints.approveDraft(id) : endpoints.rejectDraft(id), onSuccess: (_r, v) => { toast.success(v.action === 'approve' ? t('drafts_approved') : t('drafts_rejected')); void qc.invalidateQueries({ queryKey: ['drafts'] }); }, onError: (e) => toast.error((e as Error).message) });
  return <div>
    <PageHeader title={t('drafts_title')} subtitle={t('drafts_subtitle')} />
    <Card className="mb-5"><CardBody className="grid gap-3 md:grid-cols-4">
      <Field label={t('course')}><Select value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">{t('select')}</option>{courses.data?.items.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></Field>
      <Field label={t('drafts_kind')}><Select value={kind} onChange={(e) => setKind(e.target.value)}>{['mcq', 'short_answer', 'summary', 'flashcard'].map((k) => <option key={k} value={k}>{k}</option>)}</Select></Field>
      <Field label={t('topic')}><Input value={topic} onChange={(e) => setTopic(e.target.value)} /></Field>
      <div className="flex items-end"><Button disabled={!courseId || create.isPending} onClick={() => create.mutate()}><Sparkles className="h-4 w-4" />{t('drafts_generate')}</Button></div>
    </CardBody></Card>
    {isLoading ? <Loading label={t('loading')} /> : !data?.items.length ? <EmptyState title={t('noData')} /> : <div className="grid gap-4 md:grid-cols-2">{data?.items.map((d) => <Card key={d.id}><CardBody className="space-y-3">
      <div className="flex items-center justify-between"><Badge tone={d.status === 'approved' ? 'success' : d.status === 'rejected' ? 'danger' : 'warning'}>{d.status}</Badge><Badge>{d.kind}</Badge></div>
      <p className="text-xs text-amber-700">{d.is_ai_generated ? t('drafts_warning') : t('draft')}</p>
      <p className="text-xs text-slate-500">{t('source')}: {d.sources.map((s) => `${s.document_title} p.${s.page}`).join(', ') || '—'}</p>
      {editing === d.id ? <Textarea className="min-h-[180px] font-mono text-xs" value={draftText} onChange={(e) => setDraftText(e.target.value)} /> : <pre className="max-h-52 overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{JSON.stringify(d.payload, null, 2)}</pre>}
      {d.status === 'draft' && <div className="flex flex-wrap gap-2">
        {editing === d.id ? <Button size="sm" onClick={async () => { try { await endpoints.editDraft(d.id, { payload: JSON.parse(draftText) }); toast.success(t('common_saved')); setEditing(null); void qc.invalidateQueries({ queryKey: ['drafts'] }); } catch (e) { toast.error((e as Error).message); } }}>{t('save')}</Button> :
          <Button size="sm" variant="outline" onClick={() => { setEditing(d.id); setDraftText(JSON.stringify(d.payload, null, 2)); }}>{t('drafts_edit')}</Button>}
        <Button size="sm" onClick={() => act.mutate({ id: d.id, action: 'approve' })}>{t('drafts_approve')}</Button>
        <Button size="sm" variant="danger" onClick={() => act.mutate({ id: d.id, action: 'reject' })}>{t('drafts_reject')}</Button></div>}
      <p className="text-[11px] text-slate-400">{shortDate(d.created_at)}</p>
    </CardBody></Card>)}</div>}
  </div>;
}

export function MatchingPage() {
  const { t } = useTranslation();
  const skills = useQuery({ queryKey: ['skills'], queryFn: endpoints.skills });
  const [skillId, setSkillId] = useState('');
  const [matches, setMatches] = useState<any>(null);
  const request = useMutation({
    mutationFn: () => endpoints.matchingRequest({ skill_id: skillId || undefined }),
    onSuccess: async (r) => { const m = await endpoints.matches(r.id); setMatches(m); },
    onError: (e) => toast.error((e as Error).message),
  });
  return <div>
    <PageHeader title={t('matching_title')} subtitle={t('matching_subtitle')} />
    <Card><CardBody className="space-y-3"><Field label={t('name')}><Select value={skillId} onChange={(e) => setSkillId(e.target.value)}><option value="">{t('all')}</option>{skills.data?.items.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
      <Button onClick={() => request.mutate()} disabled={request.isPending}>{t('matching_request')}</Button></CardBody></Card>
    {matches && <Card className="mt-5"><CardHeader title={t('matching_score')} subtitle={JSON.stringify(matches.weights)} /><CardBody><Table headers={[t('trainer'), t('score'), t('explanation')]}>
      {matches.matches.map((m: any) => <Tr key={m.trainer_id}><Td>{m.trainer_name}</Td><Td><Badge tone="brand">{m.score}</Badge></Td><Td className="text-xs">{m.explanation}</Td></Tr>)}
      {!matches.matches.length && <Tr><Td colSpan={3}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}
  </div>;
}

export function InterventionsPage() {
  const { t } = useTranslation();
  const [refresh, setRefresh] = useState(false);
  const { data, isLoading, refetch } = useQuery({ queryKey: ['interventions', refresh], queryFn: () => endpoints.interventions(refresh), retry: false });
  return <div>
    <PageHeader title={t('interventions_title')} subtitle={t('interventions_subtitle')} action={<Button variant="outline" onClick={async () => { setRefresh(true); await refetch(); toast.success(t('success')); }}><RefreshCw className="h-4 w-4" />{t('interventions_refresh')}</Button>} />
    <Card className="mb-5"><CardBody className="flex items-center gap-2 text-xs text-slate-600"><ShieldCheck className="h-4 w-4" />{data?.note}</CardBody></Card>
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('student'), t('status'), t('details'), t('gaps_improvement')]}>
      {data?.items.map((i) => <Tr key={i.id}><Td>{i.student_name}</Td><Td><Badge tone="warning">{i.signal}</Badge></Td><Td className="text-xs">{i.detail}</Td><Td className="text-xs">{i.recommendation}</Td></Tr>)}
      {!data?.items.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}
  </div>;
}
