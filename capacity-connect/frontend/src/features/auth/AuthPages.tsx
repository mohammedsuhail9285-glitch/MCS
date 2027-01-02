import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { BrainCircuit } from 'lucide-react';
import { Button, Card, CardBody, Field, Input } from '@/components/ui';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { endpoints } from '@/services/endpoints';
import { forgotSchema, loginSchema, registerSchema, resetSchema, type RegisterValues } from '@/schemas/forms';
import { useAuth } from './AuthContext';
import { QuickDemoLogin } from './QuickDemoLogin';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-700 text-white"><BrainCircuit className="h-5 w-5" /></span>
          <span className="text-sm font-bold">{t('appName')}</span>
        </Link>
        <LanguageSelector compact />
      </header>
      <main className="mx-auto grid w-full max-w-5xl flex-1 items-start gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr,420px]">
        <section className="hidden md:block">
          <h1 className="text-3xl font-bold leading-tight text-slate-900">{t('landing_heroTitle')}</h1>
          <p className="mt-4 max-w-lg text-slate-600">{t('landing_heroText')}</p>
          <ul className="mt-8 space-y-3 text-sm text-slate-600">
            {['landing_feature1', 'landing_feature2', 'landing_feature3', 'landing_feature4'].map((k) => (
              <li key={k} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-brand-500" />{t(k)}</li>
            ))}
          </ul>
        </section>
        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-5">
              <div><h2 className="text-xl font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div>
              {children}
            </CardBody>
          </Card>
          <QuickDemoLogin />
        </div>
      </main>
    </div>
  );
}

export function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' },
  });
  return (
    <AuthShell title={t('login_title')} subtitle={t('login_subtitle')}>
      <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
        try {
          await login(v.email, v.password);
          toast.success(t('success'));
          navigate(params.get('from') || '/app');
        } catch (e) { toast.error(`${t('login_failed')}: ${(e as Error).message}`); }
      })}>
        <Field label={t('email')} error={errors.email && t(errors.email.message || 'common_required')}>
          <Input type="email" autoComplete="email" data-testid="email" {...register('email')} />
        </Field>
        <Field label={t('password')} error={errors.password && t(errors.password.message || 'common_required')}>
          <Input type="password" autoComplete="current-password" data-testid="password" {...register('password')} />
        </Field>
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? t('loading') : t('login_button')}</Button>
      </form>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <Link to="/forgot-password" className="text-brand-700 hover:underline">{t('login_forgot')}</Link>
        <span className="text-slate-500">{t('login_noAccount')} <Link to="/register" className="font-medium text-brand-700 hover:underline">{t('login_createAccount')}</Link></span>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { t } = useTranslation();
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { full_name: '', email: '', phone: '', password: '', confirm: '' },
  });
  return (
    <AuthShell title={t('register_title')} subtitle={t('tagline')}>
      <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
        try {
          await registerUser({ full_name: v.full_name, email: v.email, phone: v.phone, password: v.password, locale: localStorage.getItem('cc_language') || 'en' });
          toast.success(t('register_success')); navigate('/app/role-readiness');
        } catch (e) { toast.error((e as Error).message); }
      })}>
        <Field label={t('fullName')} error={errors.full_name && t(errors.full_name.message || 'common_required')}><Input {...register('full_name')} /></Field>
        <Field label={t('email')} error={errors.email && t(errors.email.message || 'common_invalidEmail')}><Input type="email" {...register('email')} /></Field>
        <Field label={`${t('phone')} (${t('optional')})`}><Input {...register('phone')} /></Field>
        <Field label={t('password')} hint={t('passwordHint')} error={errors.password && t(errors.password.message || 'passwordHint')}><Input type="password" {...register('password')} /></Field>
        <Field label={t('confirmPassword')} error={errors.confirm && t(errors.confirm.message || 'passwordMismatch')}><Input type="password" {...register('confirm')} /></Field>
        <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? t('loading') : t('register_button')}</Button>
      </form>
      <p className="text-sm text-slate-500">{t('register_haveAccount')} <Link to="/login" className="font-medium text-brand-700 hover:underline">{t('login_button')}</Link></p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [devToken, setDevToken] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } });
  return (
    <AuthShell title={t('forgot_title')} subtitle={t('tagline')}>
      <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
        try { const r = await endpoints.forgotPassword(v.email); toast.success(t('forgot_sent')); if (r.dev_reset_token) setDevToken(r.dev_reset_token); }
        catch (e) { toast.error((e as Error).message); }
      })}>
        <Field label={t('email')} error={errors.email && t(errors.email.message || 'common_invalidEmail')}><Input type="email" {...register('email')} /></Field>
        <Button type="submit" className="w-full" disabled={isSubmitting}>{t('forgot_button')}</Button>
      </form>
      {devToken && <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800"><p className="font-semibold">{t('forgot_devToken')}</p><Link className="break-all underline" to={`/reset-password?token=${devToken}`}>{devToken}</Link></div>}
      <Link to="/login" className="text-sm text-brand-700 hover:underline">{t('login_button')}</Link>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(resetSchema), defaultValues: { token: params.get('token') || '', password: '' },
  });
  return (
    <AuthShell title={t('reset_title')} subtitle={t('tagline')}>
      {done ? <div className="space-y-3"><p className="text-sm text-emerald-700">{t('reset_done')}</p><Button onClick={() => navigate('/login')}>{t('login_button')}</Button></div> :
        <form className="space-y-4" onSubmit={handleSubmit(async (v) => {
          try { await endpoints.resetPassword(v.token, v.password); setDone(true); toast.success(t('reset_done')); }
          catch (e) { toast.error((e as Error).message); }
        })}>
          <Field label={t('forgot_devToken')}><Input {...register('token')} /></Field>
          <Field label={t('password')} hint={t('passwordHint')} error={errors.password && t(errors.password.message || 'passwordHint')}><Input type="password" {...register('password')} /></Field>
          <Button type="submit" className="w-full" disabled={isSubmitting}>{t('reset_button')}</Button>
        </form>}
    </AuthShell>
  );
}
