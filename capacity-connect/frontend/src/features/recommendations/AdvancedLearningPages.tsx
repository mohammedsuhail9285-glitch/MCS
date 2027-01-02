import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRight, BookOpen, BrainCircuit, FileText, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, Field, Input, Loading,
  PageHeader, Select, StatCard, Table, Td, Textarea, Tr,
} from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { shortDate } from '@/utils/format';
import type { SimulationResult } from '@/types/api';

export function WhatIfPage() {
  const { t } = useTranslation();
  const cat = useQuery({ queryKey: ['simulation-catalogue'], queryFn: endpoints.simulationCatalogue });
  const saved = useQuery({ queryKey: ['simulations'], queryFn: endpoints.simulations });
  const [selected, setSelected] = useState<string[]>([]);
  const [compareSelected, setCompareSelected] = useState<string[]>([]);
  const [name, setName] = useState('My learning plan');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [comparison, setComparison] = useState<any>(null);
  const run = useMutation({
    mutationFn: () => endpoints.simulate({ name, selections: selected.map((id) => ({ course_id: id })) }),
    onSuccess: (r) => { setResult(r); toast.success(t('whatif_noChange')); },
    onError: (e) => toast.error((e as Error).message),
  });
  const compare = useMutation({
    mutationFn: () => endpoints.compare({
      names: [t('whatif_planA'), t('whatif_planB')],
      paths: [selected.map((id) => ({ course_id: id })), compareSelected.map((id) => ({ course_id: id }))],
    }),
    onSuccess: (r) => setComparison(r),
    onError: (e) => toast.error((e as Error).message),
  });
  const courses = cat.data?.items || [];
  const toggle = (id: string, list: string[], setter: (v: string[]) => void) => setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  return <div>
    <PageHeader title={t('whatif_title')} subtitle={t('whatif_subtitle')} action={<Badge tone="warning">{t('whatif_disclaimer')}</Badge>} />
    <Card><CardBody className="space-y-4">
      <Field label={t('name')}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <p className="text-sm font-medium">{t('whatif_select')}</p>
      {cat.isLoading ? <Loading label={t('loading')} /> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((c) => <label key={c.course_id} className="cursor-pointer rounded-lg border border-slate-200 p-3 hover:bg-brand-50">
          <div className="flex items-start gap-2"><input type="checkbox" checked={selected.includes(c.course_id)} onChange={() => toggle(c.course_id, selected, setSelected)} /><div><p className="font-medium">{c.title}</p><p className="text-xs text-slate-500">{c.skill_mappings.map((m) => `${m.skill_name} +${m.projected_gain}`).join(' · ')}</p></div></div>
        </label>)}
      </div>}
      <div className="flex flex-wrap gap-2"><Button disabled={!selected.length || run.isPending} onClick={() => run.mutate()}><Sparkles className="h-4 w-4" />{t('whatif_run')}</Button>
        <Button variant="outline" disabled={!selected.length || !compareSelected.length || compare.isPending} onClick={() => compare.mutate()}>{t('whatif_compare')}</Button></div>
      <p className="text-xs text-slate-500">{cat.data?.assumption} — {cat.data?.disclaimer}</p>
    </CardBody></Card>
    {result && <div className="mt-6 space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('whatif_current')} value={`${result.baseline_readiness}%`} icon={<BrainCircuit className="h-5 w-5" />} />
        <StatCard label={t('whatif_projected')} value={`${result.projected_readiness}%`} icon={<ArrowRight className="h-5 w-5" />} tone="success" />
        <StatCard label={t('whatif_delta')} value={`+${result.readiness_delta}%`} icon={<Sparkles className="h-5 w-5" />} tone="info" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader title={t('whatif_assumptions')} /><CardBody><Table headers={[t('name'), t('course'), t('score'), t('formula')]}>
          {result.assumptions.map((a, i) => <Tr key={i}><Td>{a.skill_name}</Td><Td>{a.course_title}</Td><Td>+{a.applied_gain}</Td><Td className="text-xs">{a.formula}</Td></Tr>)}
        </Table></CardBody></Card>
        <Card><CardHeader title={t('whatif_projected')} /><CardBody><Table headers={[t('name'), t('current'), t('projected'), t('gap')]}>
          {result.skill_projections.map((s) => <Tr key={s.skill_id}><Td>{s.skill_name}</Td><Td>{s.current_score}</Td><Td>{s.projected_score}</Td><Td>+{s.projected_delta}</Td></Tr>)}
        </Table><p className="mt-3 text-xs text-slate-500">{result.disclaimer}</p></CardBody></Card>
      </div>
      <Card><CardBody className="flex flex-wrap items-center gap-3"><Badge tone="success"><ShieldCheck className="mr-1 inline h-3 w-3" />{t('whatif_noChange')}</Badge><span className="text-xs text-slate-500">{t('evidence')}: {result.evidence_created} · persisted: {String(result.persisted)}</span></CardBody></Card>
    </div>}
    {comparison && <Card className="mt-6"><CardHeader title={t('whatif_compare')} /><CardBody className="space-y-2">
      {comparison.paths.map((p: any) => <div key={p.name} className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><span className="font-medium">{p.name}</span><Badge tone="brand">{p.projected_readiness}%</Badge></div>)}
      <p className="text-xs text-slate-500">{t('common_notGuaranteed')} · {comparison.disclaimer}</p>
    </CardBody></Card>}
    <Card className="mt-6"><CardHeader title={t('whatif_select')} subtitle={t('whatif_planB')} /><CardBody className="grid gap-2 md:grid-cols-3">
      {courses.map((c) => <label key={`b-${c.course_id}`} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 text-sm"><input type="checkbox" checked={compareSelected.includes(c.course_id)} onChange={() => toggle(c.course_id, compareSelected, setCompareSelected)} />{c.title}</label>)}
    </CardBody></Card>
    {!!saved.data?.items.length && <Card className="mt-6"><CardHeader title={t('assessments_history')} /><CardBody className="space-y-2 text-sm">{saved.data?.items.map((s) => <div key={s.id} className="flex justify-between"><span>{s.name} · {shortDate((s as any).created_at)}</span><Badge>{s.baseline_readiness}% → {s.projected_readiness}%</Badge></div>)}</CardBody></Card>}
  </div>;
}

export function FreshnessPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['freshness'], queryFn: endpoints.freshness });
  const reassess = useMutation({ mutationFn: endpoints.reassess, onSuccess: (r) => toast.success(r.message), onError: (e) => toast.error((e as Error).message) });
  return <div>
    <PageHeader title={t('freshness_title')} subtitle={t('freshness_subtitle')} action={<Badge tone="info">{data?.threshold_days || 90} days</Badge>} />
    <Card className="mb-5"><CardBody className="text-sm text-slate-600"><p className="font-semibold">{t('freshness_policy')}: {data?.policy}</p><p className="mt-1">{t('common_verifiedOnly')}</p></CardBody></Card>
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('name'), t('score'), t('freshness_last'), t('freshness_days'), t('status'), t('actions')]}>
      {data?.items.map((f) => <Tr key={f.skill_id}><Td className="font-medium">{f.skill_name}</Td><Td>{f.verified_score}</Td><Td>{shortDate(f.last_verified_at)}</Td><Td>{f.days_since ?? '—'}</Td><Td><Badge tone={f.needs_refresh ? 'warning' : f.status === 'fresh' ? 'success' : 'neutral'}>{f.status}</Badge><p className="mt-1 max-w-md text-xs text-slate-500">{f.recommendation}</p></Td>
        <Td><div className="flex flex-col gap-2">{f.recommended_assessment_id && <Link to={`/app/assessments/${f.recommended_assessment_id}`}><Button size="sm" variant="outline">{t('freshness_reassess')}</Button></Link>}
          <Button size="sm" variant="ghost" onClick={() => reassess.mutate(f.skill_id)}>{t('refresh')}</Button></div></Td></Tr>)}
      {!data?.items.length && <Tr><Td colSpan={6}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}
  </div>;
}

export function DoubtAssistantPage() {
  const { t } = useTranslation();
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => endpoints.courses() });
  const [courseId, setCourseId] = useState(params.get('course_id') || '');
  const [question, setQuestion] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [answer, setAnswer] = useState<any>(null);
  const docs = useQuery({ queryKey: ['documents', courseId], queryFn: () => endpoints.documents(courseId), enabled: !!courseId });
  const [file, setFile] = useState<File | null>(null);
  const ask = useMutation({
    mutationFn: () => endpoints.ask(courseId, { question, conversation_id: conversationId }),
    onSuccess: (r) => { setAnswer(r); setConversationId(r.conversation_id); },
    onError: (e) => toast.error((e as Error).message),
  });
  return <div>
    <PageHeader title={t('doubt_title')} subtitle={t('doubt_subtitle')} action={<Badge tone="info">{t('common_courseIsolation')}</Badge>} />
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card><CardBody className="space-y-3">
          <Field label={t('course')}><Select value={courseId} onChange={(e) => { setCourseId(e.target.value); setAnswer(null); setConversationId(undefined); }}>
            <option value="">{t('select')}</option>{courses.data?.items.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </Select></Field>
          <Field label={t('question')}><Textarea data-testid="doubt-question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t('doubt_placeholder')} /></Field>
          <Button disabled={!courseId || question.length < 3 || ask.isPending} onClick={() => ask.mutate()}><BrainCircuit className="h-4 w-4" />{t('doubt_ask')}</Button>
        </CardBody></Card>
        {answer && <Card><CardHeader title={t('answer')} action={<Badge tone={answer.status === 'insufficient_context' ? 'warning' : 'success'}>{answer.mode || answer.status}</Badge>} /><CardBody className="space-y-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{answer.answer}</p>
          {answer.message && <p className="text-xs text-slate-500">{answer.message}</p>}
          <div><h3 className="text-sm font-semibold">{t('doubt_citations')}</h3>
            {!answer.citations?.length && <p className="mt-1 text-sm text-slate-500">{t('doubt_insufficient')}</p>}
            <ul className="mt-2 space-y-2">{answer.citations?.map((c: any, i: number) => <li key={i} className="rounded-lg border border-slate-100 p-3 text-xs">
              <div className="flex justify-between"><span className="font-medium">{c.document_title}</span><Badge>{t('pageRef')} {c.page}</Badge></div><p className="mt-1 text-slate-600">{c.excerpt}</p>
              {c.document_id && <a className="mt-1 inline-block text-brand-700 underline" href={`/api/v1/documents/${c.document_id}/download`} target="_blank" rel="noreferrer">{t('doubt_openMaterial')}</a>}
            </li>)}</ul>
          </div>
        </CardBody></Card>}
      </div>
      <div className="space-y-5">
        <Card><CardHeader title={t('courses_materials')} /><CardBody className="space-y-3">
          <Input type="file" accept=".pdf,.txt,.md" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <Button variant="outline" size="sm" disabled={!file || !courseId} onClick={async () => {
            if (!file) return; const form = new FormData(); form.append('file', file); form.append('title', file.name);
            try { await endpoints.uploadDocument(courseId, form); toast.success(t('success')); void docs.refetch(); } catch (e) { toast.error((e as Error).message); }
          }}><FileText className="h-3 w-3" />{t('upload')}</Button>
          {docs.data?.items.map((d) => <div key={d.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs"><span>{d.title}</span><Badge>{d.page_count} p.</Badge></div>)}
          {!docs.data?.items.length && <p className="text-xs text-slate-500">{t('noData')}</p>}
        </CardBody></Card>
        <Card><CardBody className="space-y-2 text-xs text-slate-600"><p className="flex items-center gap-1 font-semibold"><ShieldCheck className="h-3 w-3" />{t('common_courseIsolation')}</p>
          <p>{t('doubt_insufficient')}</p><p><BookOpen className="mr-1 inline h-3 w-3" />{t('doubt_citations')}: {t('pageRef')}</p></CardBody></Card>
      </div>
    </div>
  </div>;
}
