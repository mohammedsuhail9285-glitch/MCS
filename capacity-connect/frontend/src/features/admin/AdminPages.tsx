import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Award, BookOpen, BrainCircuit, FileBadge, Plus, ShieldCheck, Users } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Loading,
  PageHeader, Select, StatCard, Table, Td, Textarea, Tr,
} from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { shortDate } from '@/utils/format';

export function AdminAnalyticsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['admin-analytics'], queryFn: endpoints.adminAnalytics });
  if (isLoading) return <Loading label={t('loading')} />;
  const dist = Object.entries(data?.competency_distribution || {}).map(([name, count]) => ({ name, count }));
  return <div>
    <PageHeader title={t('admin_title')} subtitle={String(data?.source || t('admin_subtitle'))} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={t('admin_users')} value={data?.total_students ?? 0} icon={<Users className="h-5 w-5" />} />
      <StatCard label={t('admin_trainers')} value={data?.total_trainers ?? 0} icon={<ShieldCheck className="h-5 w-5" />} tone="info" />
      <StatCard label={t('admin_activeCourses')} value={data?.active_courses ?? 0} icon={<BookOpen className="h-5 w-5" />} tone="warning" />
      <StatCard label={t('admin_evidence')} value={data?.verified_evidence_items ?? 0} icon={<Award className="h-5 w-5" />} tone="success" />
      <StatCard label={t('admin_enrollments')} value={data?.enrollments ?? 0} icon={<Activity className="h-5 w-5" />} />
      <StatCard label={t('assessments_title')} value={data?.assessment_attempts ?? 0} icon={<BrainCircuit className="h-5 w-5" />} tone="info" />
      <StatCard label={t('average')} value={`${data?.average_assessment_percentage ?? 0}%`} icon={<FileBadge className="h-5 w-5" />} />
      <StatCard label={t('nav_interventions')} value={data?.intervention_flags ?? 0} icon={<Activity className="h-5 w-5" />} tone="warning" />
    </div>
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title={t('admin_distribution')} /><CardBody><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={dist}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></CardBody></Card>
      <Card><CardHeader title={t('admin_readiness')} /><CardBody className="space-y-2 text-sm text-slate-600">
        {Object.entries(data?.role_readiness_distribution || {}).map(([k, v]) => <div key={k} className="flex justify-between"><span>{k.replaceAll('_', ' ')}</span><Badge tone="brand">{String(v)}</Badge></div>)}
        <p className="mt-3 text-xs text-slate-500">{t('source')}: {data?.source}</p>
      </CardBody></Card>
    </div>
  </div>;
}

export function AdminUsersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const users = useQuery({ queryKey: ['admin-users', q], queryFn: () => endpoints.adminUsers({ q }) });
  const apps = useQuery({ queryKey: ['applications'], queryFn: endpoints.applications });
  const certs = useQuery({ queryKey: ['admin-certificates'], queryFn: endpoints.certificatesAdmin });
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => endpoints.courses() });
  const update = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) => endpoints.updateUser(id, { status }), onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['admin-users'] }); }, onError: (e) => toast.error((e as Error).message) });
  const review = useMutation({ mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) => endpoints.reviewApplication(id, action), onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['applications'] }); void qc.invalidateQueries({ queryKey: ['admin-users'] }); }, onError: (e) => toast.error((e as Error).message) });
  const issue = useMutation({ mutationFn: () => endpoints.issueCertificate({ student_id: studentId, course_id: courseId }), onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['admin-certificates'] }); }, onError: (e) => toast.error((e as Error).message) });
  return <div>
    <PageHeader title={t('nav_users')} subtitle={t('admin_subtitle')} />
    <Card className="mb-5"><CardBody><Input placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" /></CardBody></Card>
    <Card className="mb-5"><CardHeader title={t('admin_users')} /><CardBody><Table headers={[t('name'), t('email'), t('role'), t('status'), t('actions')]}>
      {users.data?.items.map((u) => <Tr key={u.id}><Td className="font-medium">{u.full_name}</Td><Td>{u.email}</Td><Td>{u.roles.join(', ')}</Td><Td><Badge tone={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge></Td>
        <Td><Button size="sm" variant="outline" onClick={() => update.mutate({ id: u.id, status: u.status === 'active' ? 'suspended' : 'active' })}>{u.status === 'active' ? t('admin_suspend') : t('admin_activate')}</Button></Td></Tr>)}
      {!users.data?.items.length && <Tr><Td colSpan={5}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title={t('nav_users')} subtitle={t('admin_approve')} /><CardBody><Table headers={[t('name'), t('status'), t('actions')]}>
        {apps.data?.items.map((a) => <Tr key={a.id}><Td>{a.applicant}<p className="text-xs text-slate-500">{a.email}</p></Td><Td><Badge>{a.status}</Badge></Td><Td>{a.status === 'pending' && <div className="flex gap-2"><Button size="sm" onClick={() => review.mutate({ id: a.id, action: 'approve' })}>{t('admin_approve')}</Button><Button size="sm" variant="danger" onClick={() => review.mutate({ id: a.id, action: 'reject' })}>{t('admin_reject')}</Button></div>}</Td></Tr>)}
        {!apps.data?.items.length && <Tr><Td colSpan={3}>{t('noData')}</Td></Tr>}
      </Table></CardBody></Card>
      <Card><CardHeader title={t('admin_issueCertificate')} /><CardBody className="space-y-3">
        <Field label={t('student')}><Select value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">{t('select')}</option>{users.data?.items.filter((u) => u.roles.includes('student')).map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</Select></Field>
        <Field label={t('course')}><Select value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">{t('select')}</option>{courses.data?.items.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></Field>
        <Button disabled={!studentId || !courseId} onClick={() => issue.mutate()}><FileBadge className="h-4 w-4" />{t('admin_issueCertificate')}</Button>
        <div className="mt-3 space-y-1 text-xs">{certs.data?.items.slice(0, 6).map((c) => <div key={c.id} className="flex justify-between"><span>{c.code}</span><span>{shortDate(c.issued_at)}</span></div>)}</div>
      </CardBody></Card>
    </div>
  </div>;
}

export function CompetenciesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const comps = useQuery({ queryKey: ['competencies'], queryFn: endpoints.competencies });
  const roles = useQuery({ queryKey: ['job-roles'], queryFn: endpoints.jobRoles });
  const [form, setForm] = useState({ code: '', name: '', description: '', category: 'Technical' });
  const [roleTitle, setRoleTitle] = useState('');
  const [roleId, setRoleId] = useState('');
  const [requirements, setRequirements] = useState<Record<string, { required_score: number; weight: number; enabled: boolean }>>({});
  const createComp = useMutation({ mutationFn: () => endpoints.createCompetency(form), onSuccess: () => { toast.success(t('success')); setForm({ code: '', name: '', description: '', category: 'Technical' }); void qc.invalidateQueries({ queryKey: ['competencies'] }); }, onError: (e) => toast.error((e as Error).message) });
  const createRole = useMutation({ mutationFn: () => endpoints.createJobRole({ title: roleTitle, description: '' }), onSuccess: () => { toast.success(t('success')); setRoleTitle(''); void qc.invalidateQueries({ queryKey: ['job-roles'] }); }, onError: (e) => toast.error((e as Error).message) });
  const saveReqs = useMutation({
    mutationFn: () => endpoints.setRequirements(roleId, Object.entries(requirements).filter(([, v]) => v.enabled).map(([skill_id, v]) => ({ skill_id, required_score: v.required_score, weight: v.weight }))),
    onSuccess: () => { toast.success(t('readiness_saved')); void qc.invalidateQueries({ queryKey: ['job-roles'] }); void qc.invalidateQueries({ queryKey: ['readiness'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  return <div>
    <PageHeader title={t('nav_competencies')} subtitle={t('admin_subtitle')} />
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title={t('admin_addCompetency')} /><CardBody className="space-y-3">
        <Field label={t('title')}><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CODE" /></Field>
        <Field label={t('name')}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label={t('description')}><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Button disabled={!form.code || !form.name} onClick={() => createComp.mutate()}><Plus className="h-4 w-4" />{t('create')}</Button>
      </CardBody></Card>
      <Card><CardHeader title={t('admin_addRole')} /><CardBody className="space-y-3">
        <Field label={t('title')}><Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} /></Field>
        <Button disabled={roleTitle.length < 2} onClick={() => createRole.mutate()}><Plus className="h-4 w-4" />{t('create')}</Button>
      </CardBody></Card>
    </div>
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title={t('nav_competencies')} /><CardBody><Table headers={['Code', t('name'), t('type')]}>
        {comps.data?.items.map((c) => <Tr key={c.id}><Td>{c.code}</Td><Td>{c.name}</Td><Td><Badge>{c.category || '—'}</Badge></Td></Tr>)}
      </Table></CardBody></Card>
      <Card><CardHeader title={t('admin_requirements')} /><CardBody className="space-y-3">
        <Field label={t('role')}><Select value={roleId} onChange={(e) => {
          setRoleId(e.target.value);
          const role = roles.data?.items.find((r) => r.id === e.target.value);
          const next: Record<string, { required_score: number; weight: number; enabled: boolean }> = {};
          comps.data?.items.forEach((s) => { const r = role?.requirements.find((x) => x.skill_id === s.id); next[s.id] = { required_score: r?.required_score ?? 70, weight: r?.weight ?? 1, enabled: !!r }; });
          setRequirements(next);
        }}><option value="">{t('select')}</option>{roles.data?.items.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</Select></Field>
        {roleId && comps.data?.items.map((s) => <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 p-2 text-xs">
          <input type="checkbox" checked={requirements[s.id]?.enabled || false} onChange={(e) => setRequirements({ ...requirements, [s.id]: { ...(requirements[s.id] || { required_score: 70, weight: 1, enabled: false }), enabled: e.target.checked } })} />
          <span className="min-w-[140px] flex-1 font-medium">{s.name}</span>
          <label>{t('target')} <Input type="number" className="w-20" value={requirements[s.id]?.required_score ?? 70} onChange={(e) => setRequirements({ ...requirements, [s.id]: { ...(requirements[s.id] || { required_score: 70, weight: 1, enabled: false }), required_score: Number(e.target.value) } })} /></label>
          <label>{t('weight')} <Input type="number" step="0.1" className="w-20" value={requirements[s.id]?.weight ?? 1} onChange={(e) => setRequirements({ ...requirements, [s.id]: { ...(requirements[s.id] || { required_score: 70, weight: 1, enabled: false }), weight: Number(e.target.value) } })} /></label>
        </div>)}
        <Button disabled={!roleId} onClick={() => saveReqs.mutate()}>{t('save')}</Button>
        <p className="text-xs text-slate-500">{t('readiness_formula')}: {t('common_verifiedOnly')}</p>
      </CardBody></Card>
    </div>
  </div>;
}

export function AuditLogsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['audit-logs'], queryFn: endpoints.auditLogs });
  return <div><PageHeader title={t('admin_audit')} subtitle={t('admin_subtitle')} />
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('date'), t('status'), t('type'), t('details')]}>
      {data?.items.map((a) => <Tr key={a.id}><Td>{shortDate(a.created_at)}</Td><Td><Badge>{a.action}</Badge></Td><Td>{a.resource_type}</Td><Td className="max-w-md truncate text-xs">{JSON.stringify(a.details)}</Td></Tr>)}
      {!data?.items.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}</div>;
}

export function AIOperationsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['ai-ops'], queryFn: endpoints.aiOperations });
  return <div><PageHeader title={t('admin_aiOps')} subtitle={t('admin_subtitle')} />
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('date'), t('type'), t('source'), t('status'), t('pageRef')]}>
      {data?.items.map((a) => <Tr key={a.id}><Td>{shortDate(a.created_at)}</Td><Td>{a.kind}</Td><Td>{a.model}</Td><Td><Badge tone={a.status === 'completed' ? 'success' : 'warning'}>{a.status}</Badge></Td><Td>{a.chunks_retrieved}</Td></Tr>)}
      {!data?.items.length && <Tr><Td colSpan={5}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}</div>;
}

export function SettingsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: endpoints.settings });
  const [key, setKey] = useState('adaptive_assessment');
  const [value, setValue] = useState('{"increase_above":80,"decrease_below":60,"hints_on_decrease":true}');
  const save = useMutation({ mutationFn: () => endpoints.updateSetting({ key, value: JSON.parse(value) }), onSuccess: () => { toast.success(t('common_saved')); void qc.invalidateQueries({ queryKey: ['settings'] }); }, onError: (e) => toast.error((e as Error).message) });
  return <div><PageHeader title={t('settings')} subtitle={t('admin_subtitle')} />
    <div className="grid gap-5 lg:grid-cols-2"><Card><CardHeader title={t('settings')} /><CardBody className="space-y-3">
      <Field label="Key"><Input value={key} onChange={(e) => setKey(e.target.value)} /></Field>
      <Field label="Value (JSON)"><Textarea className="font-mono text-xs" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
      <Button onClick={() => save.mutate()}>{t('save')}</Button>
    </CardBody></Card>
    <Card><CardHeader title={t('status')} /><CardBody className="space-y-2 text-xs">{isLoading ? <Loading label={t('loading')} /> : data?.items.slice(0, 20).map((s) => <div key={s.key} className="rounded bg-slate-50 p-2"><p className="font-semibold">{s.key}</p><pre className="overflow-auto">{JSON.stringify(s.value)}</pre></div>)}
      {!data?.items.length && <EmptyState title={t('noData')} />}</CardBody></Card></div>
  </div>;
}
