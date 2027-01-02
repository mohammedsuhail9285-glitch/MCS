import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { GraduationCap, ShieldCheck, UserRound, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, CardBody } from '@/components/ui';
import { useAuth } from './AuthContext';

const icons = { student: UserRound, trainer: GraduationCap, admin: ShieldCheck };

export function QuickDemoLogin() {
  const { t } = useTranslation();
  const { config, demoAccounts, login } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const navigate = useNavigate();
  if (!config?.demo_enabled || !demoAccounts.length) return null;
  return (
    <Card className="border-brand-200 bg-brand-50/50">
      <CardBody className="space-y-3">
        <div className="flex items-center gap-2 text-brand-800">
          <Zap className="h-4 w-4" /><h2 className="text-sm font-semibold">{t('demo_title')}</h2>
        </div>
        <p className="text-xs text-slate-600">{t('demo_subtitle')} · {t('demo_notice')}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {demoAccounts.map((a) => {
            const Icon = icons[a.role as keyof typeof icons] || UserRound;
            const label = a.role === 'student' ? t('demo_student') : a.role === 'trainer' ? t('demo_trainer') : t('demo_admin');
            return (
              <Button key={a.role} variant="outline" size="sm" disabled={busy !== null}
                onClick={async () => {
                  setBusy(a.role);
                  try { await login(a.email, a.password); toast.success(t('success')); navigate('/app'); }
                  catch (e) { toast.error(`${t('login_failed')}: ${(e as Error).message}`); }
                  finally { setBusy(null); }
                }}>
                <Icon className="h-4 w-4" />{busy === a.role ? t('loading') : label}
              </Button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500">{t('demoBadge')} — {t('syntheticNote')}</p>
      </CardBody>
    </Card>
  );
}
