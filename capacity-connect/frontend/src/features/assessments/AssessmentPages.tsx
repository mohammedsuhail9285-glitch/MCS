import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRight, FileUp, Plus, Settings2 } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Loading,
  PageHeader, Select, Table, Td, Textarea, Tr,
} from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { useAuth } from '@/features/auth/AuthContext';
import { shortDate } from '@/utils/format';
import type { Question } from '@/types/api';

export function AssessmentsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ['assessments'], queryFn: () => endpoints.assessments() });
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', type: 'quiz', adaptive_enabled: false });
  const start = useMutation({
    mutationFn: endpoints.startAttempt,
    onSuccess: (a) => navigate(`/app/assessment-attempts/${a.id}`),
    onError: (e) => toast.error((e as Error).message),
  });
  const create = useMutation({
    mutationFn: () => endpoints.createAssessment({ ...form, questions: [
      { prompt: 'Which statement best describes verified competency evidence?', type: 'mcq', difficulty: 2, points: 10,
        options: [{ label: 'A trainer-finalised rubric score', is_correct: true }, { label: 'Watching a video', is_correct: false }] },
    ] }),
    onSuccess: () => { toast.success(t('success')); setShowCreate(false); void qc.invalidateQueries({ queryKey: ['assessments'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <div>
      <PageHeader title={t('assessments_title')} subtitle={t('assessments_subtitle')}
        action={user?.roles.some((r) => ['trainer', 'admin'].includes(r)) && <Button onClick={() => setShowCreate(!showCreate)}><Plus className="h-4 w-4" />{t('create')}</Button>} />
      {showCreate && <Card className="mb-5"><CardBody className="grid gap-3 md:grid-cols-2">
        <Field label={t('title')}><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label={t('description')}><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Field label={t('type')}><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="quiz">quiz</option><option value="adaptive_quiz">adaptive_quiz</option><option value="practical">practical</option></Select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.adaptive_enabled} onChange={(e) => setForm({ ...form, adaptive_enabled: e.target.checked })} />{t('assessments_adaptive')}</label>
        <Button disabled={form.title.length < 3 || create.isPending} onClick={() => create.mutate()}>{t('save')}</Button>
      </CardBody></Card>}
      {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('title'), t('type'), t('course'), t('score'), t('actions')]}>
        {data?.items.map((a) => <Tr key={a.id}><Td><Link className="font-medium hover:underline" to={`/app/assessments/${a.id}`}>{a.title}</Link><p className="text-xs text-slate-500">{a.description}</p></Td>
          <Td><Badge tone={a.adaptive_enabled ? 'info' : 'neutral'}>{a.type}</Badge></Td><Td>{a.course_title || '—'}</Td><Td>{a.pass_score}%</Td>
          <Td><div className="flex gap-2">
            {['practical', 'project'].includes(a.type) ? <Link to={`/app/assessments/${a.id}`}><Button size="sm" variant="outline"><FileUp className="h-3 w-3" />{t('assessments_practical')}</Button></Link> :
              <Button size="sm" disabled={start.isPending} onClick={() => start.mutate(a.id)}>{t('assessments_start')}<ArrowRight className="h-3 w-3" /></Button>}
          </div></Td></Tr>)}
        {!data?.items.length && <Tr><Td colSpan={5}>{t('noData')}</Td></Tr>}
      </Table></CardBody></Card>}
    </div>
  );
}

export function AssessmentDetailPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useQuery({ queryKey: ['assessment', id], queryFn: () => endpoints.assessment(id), retry: false });
  const { data: history } = useQuery({ queryKey: ['assessment-history', id], queryFn: () => endpoints.history(id) });
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState({ increase_above: 80, decrease_below: 60, max_questions: 10 });
  const [showRules, setShowRules] = useState(false);
  const start = useMutation({ mutationFn: () => endpoints.startAttempt(id), onSuccess: (a) => navigate(`/app/assessment-attempts/${a.id}`), onError: (e) => toast.error((e as Error).message) });
  const submit = useMutation({
    mutationFn: () => { const form = new FormData(); if (file) form.append('file', file); form.append('assessment_id', id); form.append('title', title); form.append('description', description); return endpoints.createSubmission(id, form); },
    onSuccess: () => { toast.success(t('assessments_submitted')); void qc.invalidateQueries({ queryKey: ['submissions'] }); setTitle(''); setDescription(''); setFile(null); },
    onError: (e) => toast.error((e as Error).message),
  });
  const updateRules = useMutation({ mutationFn: () => endpoints.setAdaptiveRules(id, rules), onSuccess: () => { toast.success(t('common_saved')); void qc.invalidateQueries({ queryKey: ['assessment', id] }); }, onError: (e) => toast.error((e as Error).message) });
  if (isLoading) return <Loading label={t('loading')} />;
  if (isError || !data) return <EmptyState title={t('noData')} />;
  const practical = ['practical', 'project'].includes(data.type);
  return (
    <div>
      <PageHeader title={data.title} subtitle={data.description} action={!practical && <Button onClick={() => start.mutate()} disabled={start.isPending}>{t('assessments_start')}</Button>} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {practical ? <Card><CardHeader title={t('assessments_practical')} subtitle={t('submissions_evaluate')} /><CardBody className="space-y-3">
            <Field label={t('title')}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label={t('description')}><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <Field label={t('assessments_fileLabel')}><Input type="file" accept=".pdf,.txt,.md,.zip,.py,.js,.ts,.json,.png,.jpg,.jpeg" onChange={(e) => setFile(e.target.files?.[0] || null)} /></Field>
            <Button onClick={() => submit.mutate()} disabled={!file || !title || submit.isPending}><FileUp className="h-4 w-4" />{t('assessments_practical')}</Button>
            {data.rubric && <div className="mt-4"><h3 className="font-semibold">{data.rubric.name}</h3><ul className="mt-2 space-y-1 text-sm text-slate-600">{data.rubric.criteria.map((c) => <li key={c.id}>{c.name} — {c.max_score} {t('points')}</li>)}</ul></div>}
          </CardBody></Card> : <Card><CardHeader title={`${t('questions')} (${data.questions.length})`} subtitle={data.note} /><CardBody className="space-y-3">
            {data.questions.map((q, i) => <div key={q.id} className="rounded-lg border border-slate-100 p-3"><p className="text-sm font-medium">{i + 1}. {q.prompt}</p><div className="mt-2 flex gap-2 text-xs"><Badge>{q.type}</Badge><Badge tone="info">{t('difficulty')} {q.difficulty}</Badge></div></div>)}
          </CardBody></Card>}
          <Card><CardHeader title={t('assessments_history')} /><CardBody><Table headers={['#', t('score'), t('status'), t('date')]}>
            {history?.items.map((h) => <Tr key={h.id}><Td>{h.attempt_no}</Td><Td>{h.percentage}%</Td><Td>{h.status}</Td><Td>{shortDate(h.submitted_at)}</Td></Tr>)}
            {!history?.items.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
          </Table></CardBody></Card>
        </div>
        <div className="space-y-5">
          <Card><CardHeader title={t('details')} /><CardBody className="space-y-2 text-sm"><p>{t('score')}: {data.pass_score}%</p><p>{t('assessments_adaptive')}: {data.adaptive_enabled ? t('yes') : t('no')}</p><p>{t('assessments_submit')}: {data.max_attempts}</p></CardBody></Card>
          <Card><CardHeader title={t('assessments_adaptive')} action={<Button size="sm" variant="ghost" onClick={() => setShowRules(!showRules)}><Settings2 className="h-4 w-4" /></Button>} />
            <CardBody className="space-y-2 text-sm"><p>{t('assessments_currentDifficulty')}: {String((data.config as Record<string, unknown>)?.min_difficulty ?? 1)}</p>
              {showRules && <div className="space-y-2">
                <Field label="> 80%"><Input type="number" value={rules.increase_above} onChange={(e) => setRules({ ...rules, increase_above: Number(e.target.value) })} /></Field>
                <Field label="< 60%"><Input type="number" value={rules.decrease_below} onChange={(e) => setRules({ ...rules, decrease_below: Number(e.target.value) })} /></Field>
                <Button size="sm" onClick={() => updateRules.mutate()}>{t('save')}</Button>
              </div>}
              <p className="text-xs text-slate-500">{t('common_verifiedOnly')}</p>
            </CardBody></Card>
        </div>
      </div>
    </div>
  );
}

export function AttemptPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const { data, isLoading, refetch } = useQuery({ queryKey: ['attempt', id], queryFn: () => endpoints.attempt(id), retry: false });
  const answer = useMutation({
    mutationFn: (q: Question) => endpoints.answer(id, { question_id: q.id, selected_option_ids: selected, text_answer: text }),
    onSuccess: async () => { setSelected([]); setText(''); await refetch(); await qc.invalidateQueries({ queryKey: ['skill-twin'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const submit = useMutation({
    mutationFn: async () => { const r = await endpoints.submitAttempt(id); const res = await endpoints.attemptResult(id); return { ...r, ...res }; },
    onSuccess: (r) => { setFinished(true); setResult(r); toast.success(t('assessments_result')); void qc.invalidateQueries({ queryKey: ['skill-twin'] }); void qc.invalidateQueries({ queryKey: ['readiness'] }); void qc.invalidateQueries({ queryKey: ['gaps'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  if (isLoading) return <Loading label={t('loading')} />;
  if (finished && result) return <div><PageHeader title={t('assessments_result')} subtitle={t('twin_scoring')} /><Card><CardBody className="space-y-3">
    <p className="text-3xl font-bold text-brand-700">{String(result.percentage ?? '—')}%</p>
    <Badge tone={result.passed ? 'success' : 'warning'}>{result.passed ? t('assessments_passed') : t('assessments_failed')}</Badge>
    <pre className="max-h-80 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{JSON.stringify(result, null, 2)}</pre>
    <Link to="/app/skill-twin"><Button>{t('nav_skillTwin')}</Button></Link>
  </CardBody></Card></div>;
  if (!data || data.status !== 'in_progress') return <EmptyState title={t('assessments_finished')} action={<Link to="/app/assessments"><Button>{t('back')}</Button></Link>} />;
  const q = data.next_question;
  if (!q) return <Card><CardBody className="space-y-3"><h2 className="text-lg font-semibold">{t('assessments_finished')}</h2><Button onClick={() => submit.mutate()} disabled={submit.isPending}>{t('assessments_submit')}</Button></CardBody></Card>;
  return (
    <div>
      <PageHeader title={`${t('assessment')} #${data.attempt_no}`} subtitle={t('assessments_adaptive')} />
      <Card><CardBody className="space-y-5">
        <div className="flex flex-wrap gap-2"><Badge tone="info">{t('difficulty')} {q.difficulty}</Badge>{data.adaptive_state && <Badge>{t('assessments_currentDifficulty')}: {data.adaptive_state.current_difficulty}</Badge>}<Badge>{q.points} {t('points')}</Badge></div>
        <h2 className="text-lg font-semibold text-slate-900">{q.prompt}</h2>
        {q.options?.length > 0 ? <div className="space-y-2">{q.options.map((o) => (
          <label key={o.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-brand-50">
            <input type={q.type === 'multi_select' ? 'checkbox' : 'radio'} name="option" checked={selected.includes(o.id)}
              onChange={() => setSelected(q.type === 'multi_select' ? selected.includes(o.id) ? selected.filter((x) => x !== o.id) : [...selected, o.id] : [o.id])} />{o.label}
          </label>
        ))}</div> : <Field label={t('answer')}><Textarea value={text} onChange={(e) => setText(e.target.value)} /></Field>}
        {q.hint && data.adaptive_state && data.adaptive_state.hint_count > 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{q.hint}</p>}
        <div className="flex gap-2"><Button disabled={(!selected.length && !text) || answer.isPending} onClick={() => answer.mutate(q)}>{t('next')}</Button>
          <Button variant="outline" onClick={() => submit.mutate()} disabled={submit.isPending}>{t('assessments_submit')}</Button></div>
      </CardBody></Card>
    </div>
  );
}
