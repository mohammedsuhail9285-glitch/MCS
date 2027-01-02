import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpen, Clock, Download, FileText, Plus, WifiOff } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Loading,
  PageHeader, Progress, Select, Table, Td, Textarea, Tr,
} from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { useAuth } from '@/features/auth/AuthContext';

export function CoursesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['courses'], queryFn: () => endpoints.courses() });
  const enroll = useMutation({
    mutationFn: endpoints.enroll,
    onSuccess: () => { toast.success(t('courses_enrolledOk')); void qc.invalidateQueries({ queryKey: ['courses'] }); void qc.invalidateQueries({ queryKey: ['enrollments'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const create = useMutation({
    mutationFn: () => endpoints.createCourse({ title, description, code: `CC-${Date.now().toString(36).toUpperCase()}`, level: 'beginner' }),
    onSuccess: () => { toast.success(t('courses_created')); setShowCreate(false); setTitle(''); setDescription(''); void qc.invalidateQueries({ queryKey: ['courses'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  const filtered = data?.items.filter((c) => `${c.title} ${c.code} ${c.description}`.toLowerCase().includes(q.toLowerCase())) || [];
  return (
    <div>
      <PageHeader title={t('courses_title')} subtitle={t('courses_subtitle')}
        action={user?.roles.some((r) => ['trainer', 'admin'].includes(r)) && <Button onClick={() => setShowCreate(!showCreate)}><Plus className="h-4 w-4" />{t('courses_create')}</Button>} />
      {showCreate && <Card className="mb-5"><CardBody className="grid gap-3 md:grid-cols-2">
        <Field label={t('title')}><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label={t('description')}><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Button onClick={() => create.mutate()} disabled={!title || create.isPending}>{t('create')}</Button>
      </CardBody></Card>}
      <div className="mb-4 flex gap-3"><Input aria-label={t('courses_search')} placeholder={t('courses_search')} value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" /></div>
      {isLoading ? <Loading label={t('loading')} /> : !filtered.length ? <EmptyState title={t('common_noResults')} /> :
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} className="flex flex-col">
              <CardBody className="flex flex-1 flex-col gap-3">
                <div className="flex items-start justify-between gap-2"><Badge tone={c.is_demo ? 'warning' : 'brand'}>{c.code}</Badge>{c.enrolled && <Badge tone="success">{t('courses_enrolled')}</Badge>}</div>
                <div><h2 className="font-semibold text-slate-900">{c.title}</h2><p className="mt-1 line-clamp-3 text-sm text-slate-500">{c.description}</p></div>
                <div className="mt-auto flex flex-wrap items-center gap-3 text-xs text-slate-500"><span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{c.module_count} {t('courses_modules')}</span><span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.estimated_hours}h</span><Badge>{c.level}</Badge></div>
                {c.enrolled && <Progress value={c.progress_pct || 0} />}
                <div className="flex gap-2">
                  <Link to={`/app/courses/${c.id}`} className="flex-1"><Button variant="outline" size="sm" className="w-full">{t('courses_open')}</Button></Link>
                  {!c.enrolled && <Button size="sm" disabled={enroll.isPending} onClick={() => enroll.mutate(c.id)}>{t('courses_enroll')}</Button>}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>}
    </div>
  );
}

export function CourseDetailPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showModule, setShowModule] = useState(false);
  const [moduleTitle, setModuleTitle] = useState('');
  const [showLesson, setShowLesson] = useState(false);
  const [lesson, setLesson] = useState({ title: '', summary: '', content: '' });
  const { data, isLoading, isError } = useQuery({ queryKey: ['course', id], queryFn: () => endpoints.course(id), retry: false });
  const enroll = useMutation({ mutationFn: () => endpoints.enroll(id), onSuccess: () => { toast.success(t('courses_enrolledOk')); void qc.invalidateQueries({ queryKey: ['course', id] }); void qc.invalidateQueries({ queryKey: ['enrollments'] }); }, onError: (e) => toast.error((e as Error).message) });
  const complete = useMutation({ mutationFn: endpoints.completeLesson, onSuccess: () => { toast.success(t('courses_lessonDone')); void qc.invalidateQueries({ queryKey: ['course', id] }); void qc.invalidateQueries({ queryKey: ['enrollments'] }); }, onError: (e) => toast.error((e as Error).message) });
  const pack = useMutation({ mutationFn: () => endpoints.createOfflinePack(id), onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['offline-packs'] }); }, onError: (e) => toast.error((e as Error).message) });
  const addModule = useMutation({ mutationFn: () => endpoints.createModule(id, { title: moduleTitle, description: '' }), onSuccess: () => { setShowModule(false); setModuleTitle(''); void qc.invalidateQueries({ queryKey: ['course', id] }); }, onError: (e) => toast.error((e as Error).message) });
  const addLesson = useMutation({ mutationFn: () => endpoints.createLesson(id, { module_id: data?.modules[0]?.id, title: lesson.title, summary: lesson.summary, content: lesson.content || lesson.summary }), onSuccess: () => { setShowLesson(false); setLesson({ title: '', summary: '', content: '' }); void qc.invalidateQueries({ queryKey: ['course', id] }); }, onError: (e) => toast.error((e as Error).message) });
  const canEdit = !!user?.roles.some((r) => ['trainer', 'admin'].includes(r));
  if (isLoading) return <Loading label={t('loading')} />;
  if (isError || !data) return <EmptyState title={t('common_noResults')} />;
  return (
    <div>
      <PageHeader title={data.title} subtitle={data.description} action={<div className="flex gap-2">
        {!data.enrolled && <Button onClick={() => enroll.mutate()}>{t('courses_enroll')}</Button>}
        {data.enrolled && <Button variant="outline" onClick={() => pack.mutate()}><WifiOff className="h-4 w-4" />{t('courses_offline')}</Button>}
      </div>} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card><CardHeader title={t('courses_modules')} action={canEdit && <Button size="sm" variant="outline" onClick={() => setShowModule(!showModule)}><Plus className="h-3 w-3" />{t('courses_addModule')}</Button>} />
            <CardBody className="space-y-3">
              {showModule && <div className="flex gap-2"><Input value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} placeholder={t('title')} /><Button onClick={() => addModule.mutate()} disabled={!moduleTitle}>{t('save')}</Button></div>}
              {showLesson && <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                <Input value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} placeholder={t('title')} />
                <Input value={lesson.summary} onChange={(e) => setLesson({ ...lesson, summary: e.target.value })} placeholder={t('description')} />
                <Textarea value={lesson.content} onChange={(e) => setLesson({ ...lesson, content: e.target.value })} placeholder={t('description')} />
                <Button size="sm" onClick={() => addLesson.mutate()} disabled={!lesson.title || !lesson.summary || !data.modules.length}>{t('save')}</Button>
              </div>}
              {data.modules.map((m) => (
                <div key={m.id} className="rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h3 className="font-semibold text-slate-800">{m.title}</h3><Badge>{m.lessons.length} {t('courses_lessons')}</Badge></div>
                  <ul className="divide-y divide-slate-100">{m.lessons.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div><p className="text-sm font-medium text-slate-700">{l.title}</p><p className="text-xs text-slate-500">{l.summary}</p>{l.objectives?.length > 0 && <p className="mt-1 text-xs text-brand-700">{l.objectives.join(' · ')}</p>}</div>
                      {data.enrolled && <Button size="sm" variant="secondary" onClick={() => complete.mutate(l.id)}>{t('courses_completeLesson')}</Button>}
                    </li>
                  ))}</ul>
                </div>
              ))}
              {canEdit && data.modules.length > 0 && <Button variant="outline" size="sm" onClick={() => setShowLesson(!showLesson)}><Plus className="h-3 w-3" />{t('courses_addLesson')}</Button>}
              {!data.modules.length && <EmptyState title={t('noData')} />}
            </CardBody></Card>
          <Card><CardHeader title={t('courses_materials')} /><CardBody>
            <Table headers={[t('title'), t('type'), t('actions')]}>
              {data.resources.map((r) => <Tr key={r.id}><Td>{r.title}</Td><Td><Badge>{r.type}</Badge></Td><Td><Button size="sm" variant="outline" onClick={() => void window.open(`/api/v1/resources/${r.id}/download`, '_blank')}><FileText className="h-3 w-3" />{t('open')}</Button></Td></Tr>)}
              {!data.resources.length && <Tr><Td colSpan={3}>{t('noData')}</Td></Tr>}
            </Table>
          </CardBody></Card>
        </div>
        <div className="space-y-5">
          <Card><CardHeader title={t('courses_progress')} /><CardBody className="space-y-3">
            <Progress value={data.progress_pct || 0} /><p className="text-2xl font-bold text-brand-700">{data.progress_pct || 0}%</p>
            <p className="text-xs text-slate-500">{t('courses_completeLesson')} → {t('common_offlineHint')}</p>
          </CardBody></Card>
          <Card><CardHeader title={t('courses_skillMap')} /><CardBody className="space-y-3">
            {data.skill_mappings.map((s) => <div key={s.skill_id} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0"><span className="text-sm font-medium">{s.skill_name}</span><Badge tone="brand">+{s.projected_gain}</Badge></div>)}
            <p className="text-xs text-slate-500">{t('whatif_assumptions')}: {t('common_notGuaranteed')}</p>
          </CardBody></Card>
          <Card><CardBody><Link to={`/app/doubt-assistant?course_id=${data.id}`}><Button variant="outline" className="w-full"><BookOpen className="h-4 w-4" />{t('nav_doubt')}</Button></Link></CardBody></Card>
        </div>
      </div>
    </div>
  );
}

export function EnrollmentsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['enrollments'], queryFn: endpoints.enrollments });
  if (isLoading) return <Loading label={t('loading')} />;
  return <div><PageHeader title={t('courses_enrolled')} subtitle={t('courses_progress')} />
    <Card><CardBody><Table headers={[t('course'), t('status'), t('courses_progress'), t('actions')]}>
      {data?.items.map((e) => <Tr key={e.id}><Td>{e.course_title} <span className="text-xs text-slate-400">({e.course_code})</span></Td><Td><Badge tone={e.status === 'completed' ? 'success' : 'info'}>{e.status}</Badge></Td><Td><div className="flex items-center gap-2"><Progress value={e.progress_pct} className="w-28" />{e.progress_pct}%</div></Td><Td><Link to={`/app/courses/${e.course_id}`}><Button size="sm" variant="outline">{t('open')}</Button></Link></Td></Tr>)}
      {!data?.items.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card></div>;
}

export function DocumentsPage() {
  const { t } = useTranslation();
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const courseId = params.get('course_id') || '';
  const { data: courses } = useQuery({ queryKey: ['courses'], queryFn: () => endpoints.courses() });
  const [id, setId] = useState(courseId || courses?.items[0]?.id || '');
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['documents', id], queryFn: () => endpoints.documents(id), enabled: !!id });
  const [file, setFile] = useState<File | null>(null);
  return <div><PageHeader title={t('courses_materials')} subtitle={t('doubt_subtitle')} />
    <Card><CardBody className="space-y-4">
      <Field label={t('course')}><Select value={id} onChange={(e) => setId(e.target.value)}>{courses?.items.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></Field>
      <div className="flex flex-wrap items-center gap-2"><Input type="file" accept=".pdf,.txt,.md" onChange={(e) => setFile(e.target.files?.[0] || null)} className="max-w-sm" />
        <Button disabled={!file || !id} onClick={async () => { if (!file) return; const form = new FormData(); form.append('file', file); form.append('title', file.name); try { await endpoints.uploadDocument(id, form); toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['documents', id] }); } catch (e) { toast.error((e as Error).message); } }}>{t('upload')}</Button></div>
      {isLoading ? <Loading label={t('loading')} /> : <Table headers={[t('title'), t('file'), t('pageRef'), t('status')]}>
        {data?.items.map((d) => <Tr key={d.id}><Td>{d.title}</Td><Td>{d.filename}</Td><Td>{d.page_count}</Td><Td><Badge tone={d.status === 'indexed' ? 'success' : 'warning'}>{d.status}</Badge></Td></Tr>)}
        {!data?.items.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
      </Table>}
      <p className="flex items-center gap-1 text-xs text-slate-500"><Download className="h-3 w-3" />{t('common_courseIsolation')}</p>
    </CardBody></Card></div>;
}
