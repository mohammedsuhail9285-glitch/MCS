import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Award, Bell, CheckCircle2, Download, FileBadge, RefreshCw, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import {
  Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Loading,
  PageHeader, Progress, StatCard, Table, Td, Tr,
} from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { downloadFile } from '@/services/api';
import { shortDate, formatBytes } from '@/utils/format';

export function PortfolioPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['portfolio'], queryFn: endpoints.portfolio });
  const [displayName, setDisplayName] = useState('');
  const [consent, setConsent] = useState(false);
  const [settings, setSettings] = useState({ include_skills: true, include_projects: true, include_certificates: true, include_readiness: true });
  const publish = useMutation({ mutationFn: () => endpoints.publishPortfolio({ display_name: displayName || 'Learner Portfolio', consent, ...settings }), onSuccess: () => { toast.success(t('portfolio_published')); void qc.invalidateQueries({ queryKey: ['portfolio'] }); }, onError: (e) => toast.error((e as Error).message) });
  const revoke = useMutation({ mutationFn: endpoints.revokePortfolio, onSuccess: () => { toast.success(t('portfolio_revoked')); void qc.invalidateQueries({ queryKey: ['portfolio'] }); }, onError: (e) => toast.error((e as Error).message) });
  const update = useMutation({ mutationFn: (items: unknown[]) => endpoints.updatePortfolioItems(items), onSuccess: () => { toast.success(t('common_saved')); void qc.invalidateQueries({ queryKey: ['portfolio'] }); }, onError: (e) => toast.error((e as Error).message) });
  if (isLoading) return <Loading label={t('loading')} />;
  return <div>
    <PageHeader title={t('portfolio_title')} subtitle={t('portfolio_subtitle')} action={data?.published && <Button variant="danger" onClick={() => revoke.mutate()}><ShieldCheck className="h-4 w-4" />{t('portfolio_revoke')}</Button>} />
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title={t('portfolio_publish')} /><CardBody className="space-y-3">
        <Field label={t('name')}><Input value={displayName || data?.display_name || ''} onChange={(e) => setDisplayName(e.target.value)} /></Field>
        <label className="flex items-center gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-900"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{t('consent')}</label>
        {Object.entries(settings).map(([k, v]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v} onChange={(e) => setSettings({ ...settings, [k]: e.target.checked })} />{k.replaceAll('_', ' ')}</label>)}
        <Button disabled={!consent} onClick={() => publish.mutate()}>{t('portfolio_publish')}</Button>
        {!consent && <p className="text-xs text-rose-600">{t('portfolio_consentRequired')}</p>}
      </CardBody></Card>
      <Card><CardHeader title={t('status')} /><CardBody className="space-y-3">
        <p className="text-sm"><span className="text-slate-500">{t('status')}:</span> <Badge tone={data?.published ? 'success' : 'neutral'}>{data?.published ? t('publish') : t('notVerified')}</Badge></p>
        {data?.public_url && <div><p className="text-xs text-slate-500">{t('portfolio_publicUrl')}</p><Link className="text-sm text-brand-700 underline" to={data.public_url} target="_blank">{data.public_url}</Link></div>}
        <p className="text-xs text-slate-500">{t('consent')} · {shortDate(data?.consent_at)}</p>
        <p className="text-xs text-slate-500">{data?.message}</p>
      </CardBody></Card>
    </div>
    <Card className="mt-5"><CardHeader title={t('portfolio_approvedItems')} action={<Button size="sm" variant="outline" onClick={() => update.mutate((data?.items || []).map((i) => ({ item_type: i.item_type, ref_id: i.ref_id, title: i.title, summary: i.summary, is_approved: i.is_approved })))}>{t('save')}</Button>} />
      <CardBody><Table headers={[t('type'), t('title'), t('description'), t('status')]}>
        {data?.items?.map((i) => <Tr key={i.id}><Td><Badge>{i.item_type}</Badge></Td><Td>{i.title}</Td><Td className="text-xs">{i.summary}</Td><Td><button onClick={() => { const items = (data.items || []).map((x) => ({ item_type: x.item_type, ref_id: x.ref_id, title: x.title, summary: x.summary, is_approved: x.id === i.id ? !x.is_approved : x.is_approved })); void update.mutate(items); }}><Badge tone={i.is_approved ? 'success' : 'danger'}>{i.is_approved ? t('yes') : t('no')}</Badge></button></Td></Tr>)}
        {!data?.items?.length && <Tr><Td colSpan={4}>{t('noData')}</Td></Tr>}
      </Table></CardBody></Card>
  </div>;
}

export function CertificatesPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['certificates'], queryFn: endpoints.certificates });
  return <div>
    <PageHeader title={t('certificates_title')} subtitle={t('certificates_subtitle')} action={<Button variant="outline" onClick={async () => { try { await downloadFile('/skill-passport/me/pdf', 'skill-passport.pdf'); } catch (e) { toast.error((e as Error).message); } }}><FileBadge className="h-4 w-4" />{t('nav_passport')}</Button>} />
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('title'), t('course'), t('status'), t('date'), t('actions')]}>
      {data?.items.map((c) => <Tr key={c.id}><Td>{c.title}<p className="font-mono text-xs text-slate-500">{c.code}</p></Td><Td>{c.course_title || '—'}</Td><Td><Badge tone={c.status === 'active' ? 'success' : 'danger'}>{c.status}</Badge></Td><Td>{shortDate(c.issued_at)}</Td>
        <Td><div className="flex gap-2"><Button size="sm" variant="outline" onClick={async () => { try { await downloadFile(`/certificates/${c.id}/pdf`, `certificate-${c.code}.pdf`); } catch (e) { toast.error((e as Error).message); } }}><Download className="h-3 w-3" />PDF</Button>
          <Link to={`/verify-certificate?code=${c.code}`}><Button size="sm" variant="ghost"><ShieldCheck className="h-3 w-3" />{t('certificates_verify')}</Button></Link></div></Td></Tr>)}
      {!data?.items.length && <Tr><Td colSpan={5}>{t('noData')}</Td></Tr>}
    </Table></CardBody></Card>}
  </div>;
}

export function GamificationPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({ queryKey: ['gamification'], queryFn: endpoints.gamification });
  if (isLoading) return <Loading label={t('loading')} />;
  return <div>
    <PageHeader title={t('gamification_title')} subtitle={t('gamification_subtitle')} />
    <div className="grid gap-4 sm:grid-cols-3"><StatCard label={t('gamification_streak')} value={data?.streak.current ?? 0} icon={<Award className="h-5 w-5" />} />
      <StatCard label={t('gamification_longest')} value={data?.streak.longest ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} tone="info" />
      <StatCard label={t('stat_evidence')} value={data?.verified_evidence_count ?? 0} icon={<ShieldCheck className="h-5 w-5" />} tone="success" /></div>
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title={t('gamification_badges')} /><CardBody className="flex flex-wrap gap-2">{data?.badges.map((b, i) => <Badge key={`${b.code}-${i}`} tone="brand">{b.name}</Badge>)}{!data?.badges.length && <EmptyState title={t('noData')} />}</CardBody></Card>
      <Card><CardHeader title={t('gamification_milestones')} /><CardBody className="space-y-3">{data?.milestones.map((m) => <div key={m.name}><div className="mb-1 flex justify-between text-sm"><span>{m.name}</span><Badge tone={m.reached ? 'success' : 'neutral'}>{m.reached ? t('yes') : t('no')}</Badge></div><Progress value={m.reached ? 100 : Math.min(100, (data.verified_evidence_count / m.target) * 100)} /></div>)}</CardBody></Card>
    </div>
    <Card className="mt-5"><CardBody className="text-xs text-slate-600">{data?.policy}</CardBody></Card>
  </div>;
}

export function OfflinePacksPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<any>({ queryKey: ['offline-packs'], queryFn: endpoints.offlinePacks });
  const [courseId, setCourseId] = useState('');
  const create = useMutation({ mutationFn: () => endpoints.createOfflinePack(courseId || data?.enrolled_courses?.[0]?.id), onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['offline-packs'] }); }, onError: (e) => toast.error((e as Error).message) });
  const sync = useMutation({
    mutationFn: (id: string) => { const cached = JSON.parse(localStorage.getItem(`cc-offline-${id}`) || '[]') as string[]; return endpoints.syncOfflinePack(id, { completed_lesson_ids: cached }); },
    onSuccess: (r) => { toast.success(r.message); void qc.invalidateQueries({ queryKey: ['offline-packs'] }); void qc.invalidateQueries({ queryKey: ['enrollments'] }); },
    onError: (e) => toast.error((e as Error).message),
  });
  return <div>
    <PageHeader title={t('offline_title')} subtitle={t('offline_subtitle')} action={<Badge tone={navigator.onLine ? 'success' : 'warning'}>{navigator.onLine ? <><Wifi className="mr-1 inline h-3 w-3" />{t('common_online')}</> : <><WifiOff className="mr-1 inline h-3 w-3" />{t('common_offline')}</>}</Badge>} />
    <Card className="mb-5"><CardBody className="flex flex-wrap items-end gap-3">
      <label className="min-w-[240px] flex-1"><span className="text-sm font-medium">{t('course')}</span><select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
        {data?.enrolled_courses?.map((c: any) => <option key={c.id} value={c.id}>{c.title} (v{c.latest_version})</option>)}
      </select></label>
      <Button onClick={() => create.mutate()} disabled={create.isPending || !data?.enrolled_courses?.length}><Download className="h-4 w-4" />{t('offline_create')}</Button>
      <p className="text-xs text-slate-500">{t('common_offlineHint')}</p>
    </CardBody></Card>
    {isLoading ? <Loading label={t('loading')} /> : <Card><CardBody><Table headers={[t('course'), t('offline_version'), t('offline_size'), t('offline_status'), t('actions')]}>
      {data?.items?.map((p: any) => <Tr key={p.id}><Td>{p.course_title || p.course_id}</Td><Td>v{p.version}</Td><Td>{formatBytes(p.size_bytes || 0)}</Td><Td><Badge tone={p.status === 'synced' ? 'success' : 'warning'}>{p.sync_status || p.status}</Badge></Td>
        <Td><div className="flex gap-2"><Button size="sm" variant="outline" onClick={async () => { try { await downloadFile(`/offline-packs/${p.id}/download`, `study-pack-v${p.version}.json`); localStorage.setItem(`cc-offline-${p.id}`, JSON.stringify((p.items?.lesson_summaries || []).slice(0, 1).map((l: any) => l.id))); } catch (e) { toast.error((e as Error).message); } }}><Download className="h-3 w-3" />{t('offline_download')}</Button>
          <Button size="sm" onClick={() => sync.mutate(p.id)}><RefreshCw className="h-3 w-3" />{t('offline_sync')}</Button></div></Td></Tr>)}
      {!data?.items?.length && <Tr><Td colSpan={5}>{t('noData')}</Td></Tr>}
    </Table><p className="mt-3 text-xs text-slate-500">{t('offline_synced')}</p></CardBody></Card>}
  </div>;
}

export function NotificationsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['notifications'], queryFn: endpoints.notifications });
  const read = useMutation({ mutationFn: endpoints.markRead, onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }), onError: (e) => toast.error((e as Error).message) });
  const readAll = useMutation({ mutationFn: endpoints.readAll, onSuccess: () => { toast.success(t('success')); void qc.invalidateQueries({ queryKey: ['notifications'] }); }, onError: (e) => toast.error((e as Error).message) });
  return <div>
    <PageHeader title={t('notifications_title')} subtitle={`${data?.unread_count || 0} unread`} action={<Button variant="outline" onClick={() => readAll.mutate()}><Bell className="h-4 w-4" />{t('notifications_markAll')}</Button>} />
    {isLoading ? <Loading label={t('loading')} /> : !data?.items.length ? <EmptyState title={t('notifications_empty')} /> : <div className="space-y-3">{data?.items.map((n) => <Card key={n.id}><CardBody className="flex items-start justify-between gap-3">
      <div><div className="flex items-center gap-2"><h2 className="font-medium">{n.title}</h2><Badge tone={n.is_read ? 'neutral' : 'brand'}>{n.type}</Badge></div><p className="mt-1 text-sm text-slate-600">{n.body}</p><p className="mt-1 text-xs text-slate-400">{shortDate(n.created_at)}</p></div>
      <div className="flex gap-2">{n.link && <Link to={n.link.replace('/app', '/app')}><Button size="sm" variant="outline">{t('open')}</Button></Link>}{!n.is_read && <Button size="sm" variant="ghost" onClick={() => read.mutate(n.id)}>{t('notifications_markRead')}</Button>}</div>
    </CardBody></Card>)}</div>}
  </div>;
}
