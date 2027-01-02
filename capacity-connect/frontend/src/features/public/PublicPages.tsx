import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRight, BookOpen, BrainCircuit, CheckCircle2, FileBadge, Mail, ShieldCheck, Target } from 'lucide-react';
import { Badge, Button, Card, CardBody, EmptyState, Field, Input, Loading, PageHeader, Textarea } from '@/components/ui';
import { endpoints } from '@/services/endpoints';
import { contactSchema } from '@/schemas/forms';
import { shortDate } from '@/utils/format';

export function LandingPage() {
  const { t } = useTranslation();
  const features = [
    { icon: BrainCircuit, k: 'landing_feature1', d: 'landing_feature1Text' },
    { icon: Target, k: 'landing_feature2', d: 'landing_feature2Text' },
    { icon: BookOpen, k: 'landing_feature3', d: 'landing_feature3Text' },
    { icon: ShieldCheck, k: 'landing_feature4', d: 'landing_feature4Text' },
  ];
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-800 to-brand-700 px-4 py-20 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Badge tone="brand" className="bg-white/10 text-brand-50">{t('appName')}</Badge>
          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">{t('landing_heroTitle')}</h1>
          <p className="mt-5 max-w-2xl text-lg text-brand-50">{t('landing_heroText')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/app"><Button size="lg" className="bg-white text-brand-800 hover:bg-brand-50">{t('landing_cta')}<ArrowRight className="h-4 w-4" /></Button></Link>
            <Link to="/login"><Button size="lg" variant="outline" className="border-white/40 bg-transparent text-white hover:bg-white/10">{t('landing_demo')}</Button></Link>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {[['landing_stat1', '5 questions'], ['landing_stat2', '100% explainable'], ['landing_stat3', 'page citations']].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-white/15 bg-white/5 p-4"><p className="text-xl font-semibold">{v}</p><p className="text-sm text-brand-100">{t(k)}</p></div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-slate-900">{t('landing_featuresTitle')}</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {features.map(({ icon: Icon, k, d }) => (
            <Card key={k}><CardBody className="flex gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700"><Icon className="h-5 w-5" /></span>
              <div><h3 className="font-semibold text-slate-900">{t(k)}</h3><p className="mt-1 text-sm text-slate-600">{t(d)}</p></div></CardBody></Card>
          ))}
        </div>
      </section>
    </div>
  );
}

export function FeaturesPage() {
  const { t } = useTranslation();
  return <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6"><PageHeader title={t('landing_featuresTitle')} subtitle={t('tagline')} />
    <div className="grid gap-4 sm:grid-cols-2">
      {['landing_feature1', 'landing_feature2', 'landing_feature3', 'landing_feature4', 'nav_whatIf', 'nav_heatmap', 'nav_portfolio', 'nav_passport'].map((k) => (
        <Card key={k}><CardBody><h2 className="font-semibold">{t(k)}</h2><p className="mt-2 text-sm text-slate-600">{t(`${k}Text`, t('tagline'))}</p></CardBody></Card>
      ))}
    </div></div>;
}

export function HowItWorksPage() {
  const { t } = useTranslation();
  return <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6"><PageHeader title={t('landing_howTitle')} subtitle={t('tagline')} />
    <div className="space-y-4">{[1, 2, 3].map((n) => (
      <Card key={n}><CardBody className="flex gap-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-700 font-bold text-white">{n}</span>
        <div><h2 className="font-semibold">{t(`landing_step${n}`)}</h2><p className="mt-1 text-sm text-slate-600">{t(`landing_step${n}Text`)}</p></div></CardBody></Card>
    ))}</div>
    <div className="mt-6"><Link to="/register"><Button>{t('register_button')}</Button></Link></div></div>;
}

export function AboutPage() {
  const { t } = useTranslation();
  return <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6"><PageHeader title={t('landing_aboutTitle')} subtitle={t('tagline')} />
    <Card><CardBody className="space-y-4 text-slate-600"><p>{t('landing_aboutText')}</p>
      <p className="text-sm">{t('footer_rights')}</p></CardBody></Card></div>;
}

export function ContactPage() {
  const { t } = useTranslation();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(contactSchema), defaultValues: { name: '', email: '', message: '' },
  });
  return <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6"><PageHeader title={t('landing_contactTitle')} subtitle={t('landing_contactText')} />
    <Card><CardBody><form className="space-y-4" onSubmit={handleSubmit(async (v) => {
      try { await endpoints.contact(v); toast.success(t('landing_contactSent')); reset(); }
      catch (e) { toast.error((e as Error).message); }
    })}>
      <Field label={t('name')} error={errors.name && t(errors.name.message || 'common_required')}><Input {...register('name')} /></Field>
      <Field label={t('email')} error={errors.email && t(errors.email.message || 'common_invalidEmail')}><Input type="email" {...register('email')} /></Field>
      <Field label={t('description')} error={errors.message && t(errors.message.message || 'common_required')}><Textarea {...register('message')} /></Field>
      <Button type="submit" disabled={isSubmitting}><Mail className="h-4 w-4" />{t('landing_contactButton')}</Button>
    </form></CardBody></Card></div>;
}

export function CertificateVerifyPage() {
  const { t } = useTranslation();
  const [code, setCode] = useQueryStateCode();
  const { data, isFetching, refetch } = useQuery({
    queryKey: ['certificate-verify', code], queryFn: () => endpoints.verifyCertificate(code), enabled: !!code,
  });
  return <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6"><PageHeader title={t('landing_verifyTitle')} subtitle={t('nav_certificates')} />
    <Card><CardBody className="space-y-4">
      <div className="flex gap-2"><Input aria-label={t('landing_verifyTitle')} value={code} onChange={(e) => setCode(e.target.value)} placeholder="CC-XXXXXXXXXXXX" />
        <Button onClick={() => void refetch()} disabled={!code || isFetching}><FileBadge className="h-4 w-4" />{t('landing_verifyButton')}</Button></div>
      {data && (data.valid ? <div className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800"><p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4" />{t('landing_verifyValid')}</p>
        <p className="mt-2">{data.student_name} · {data.course_title} · {shortDate(data.issued_at)}</p></div> :
        <p className="text-sm text-rose-600">{t('landing_verifyInvalid')}</p>)}
    </CardBody></Card></div>;
}

function useQueryStateCode(): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams();
  const code = params.get('code') || '';
  return [code, (v: string) => setParams(v ? { code: v } : {})];
}

export function PublicPortfolioPage() {
  const { t } = useTranslation();
  const { slug = '' } = useParams();
  const { data, isLoading, isError } = useQuery({ queryKey: ['public-portfolio', slug], queryFn: () => endpoints.publicPortfolio(slug), retry: false });
  if (isLoading) return <div className="mx-auto max-w-4xl px-4 py-14"><Loading label={t('loading')} /></div>;
  if (isError || !data) return <div className="mx-auto max-w-4xl px-4 py-14"><EmptyState title={t('portfolio_notFound')} /></div>;
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold text-slate-900">{data.display_name}</h1><Badge tone="success">{t('portfolio_readOnly')}</Badge></div>
      <p className="mt-2 text-sm text-slate-500">{t('portfolio_publicTitle')} · {shortDate(data.consent_at)}</p>
      {data.target_role_readiness && <Card className="mt-6"><CardBody><p className="text-sm text-slate-500">{t('stat_readiness')} · {data.target_role_readiness.role_title}</p><p className="text-3xl font-bold text-brand-700">{data.target_role_readiness.readiness_percentage}%</p></CardBody></Card>}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Card><CardBody><h2 className="font-semibold">{t('stat_verifiedSkills')}</h2><ul className="mt-3 space-y-2">{data.verified_skills.map((s) => <li key={s.skill_id} className="text-sm text-slate-600"><strong>{s.skill_name}</strong> — {s.summary}</li>)}</ul></CardBody></Card>
        <Card><CardBody><h2 className="font-semibold">{t('nav_certificates')}</h2><ul className="mt-3 space-y-2">{data.certificates.map((c, i) => <li key={i} className="text-sm text-slate-600">{c.title} — {c.summary}</li>)}</ul>
          {!data.certificates.length && <p className="mt-2 text-sm text-slate-400">{t('noData')}</p>}</CardBody></Card>
        <Card><CardBody><h2 className="font-semibold">{t('nav_portfolio')}</h2><ul className="mt-3 space-y-2">{data.top_projects.map((p, i) => <li key={i} className="text-sm text-slate-600"><strong>{p.title}</strong> — {p.summary}</li>)}</ul>
          {!data.top_projects.length && <p className="mt-2 text-sm text-slate-400">{t('noData')}</p>}</CardBody></Card>
        <Card><CardBody><h2 className="font-semibold">{t('evidence')}</h2><ul className="mt-3 space-y-2">{data.evidence_summaries.map((e, i) => <li key={i} className="text-sm text-slate-600">{e.title} — {e.summary}</li>)}</ul>
          {!data.evidence_summaries.length && <p className="mt-2 text-sm text-slate-400">{t('noData')}</p>}</CardBody></Card>
      </div>
      <p className="mt-6 text-xs text-slate-500">{data.notice}</p>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return <div className="mx-auto max-w-2xl px-4 py-20"><EmptyState title={t('portfolio_notFound')} hint={t('tagline')} action={<Link to="/"><Button>{t('landing_cta')}</Button></Link>} /></div>;
}
