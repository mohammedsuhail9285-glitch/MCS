import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Activity, Award, Bell, BookOpen, BrainCircuit, ClipboardCheck, FileBadge,
  Gauge, GraduationCap, LayoutDashboard, LogOut, Menu, Settings2, ShieldCheck,
  Sparkles, Target, Users, Wifi, WifiOff, X,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { LanguageSelector } from './LanguageSelector';
import { useAuth } from '@/features/auth/AuthContext';
import { endpoints } from '@/services/endpoints';

interface NavItem { to: string; label: string; icon: typeof LayoutDashboard }
const learner: NavItem[] = [
  { to: '/app', label: 'nav_dashboard', icon: LayoutDashboard },
  { to: '/app/courses', label: 'nav_courses', icon: BookOpen },
  { to: '/app/assessments', label: 'nav_assessments', icon: ClipboardCheck },
  { to: '/app/skill-twin', label: 'nav_skillTwin', icon: BrainCircuit },
  { to: '/app/gaps', label: 'nav_gaps', icon: Activity },
  { to: '/app/role-readiness', label: 'nav_readiness', icon: Gauge },
  { to: '/app/recommendations', label: 'nav_recommendations', icon: Sparkles },
  { to: '/app/what-if', label: 'nav_whatIf', icon: Target },
  { to: '/app/freshness', label: 'nav_freshness', icon: Wifi },
];
const extra: NavItem[] = [
  { to: '/app/doubt-assistant', label: 'nav_doubt', icon: BrainCircuit },
  { to: '/app/portfolio', label: 'nav_portfolio', icon: ShieldCheck },
  { to: '/app/certificates', label: 'nav_certificates', icon: FileBadge },
  { to: '/app/gamification', label: 'nav_gamification', icon: Award },
  { to: '/app/offline-packs', label: 'nav_offline', icon: WifiOff },
  { to: '/app/notifications', label: 'nav_notifications', icon: Bell },
  { to: '/app/profile', label: 'profile_title', icon: Settings2 },
];
const trainerNav: NavItem[] = [
  { to: '/app/trainer', label: 'nav_trainerHome', icon: LayoutDashboard },
  { to: '/app/submissions', label: 'nav_submissions', icon: ClipboardCheck },
  { to: '/app/heatmap', label: 'nav_heatmap', icon: Activity },
  { to: '/app/content-drafts', label: 'nav_drafts', icon: Sparkles },
  { to: '/app/matching', label: 'nav_matching', icon: Users },
  { to: '/app/interventions', label: 'nav_interventions', icon: Gauge },
];
const adminNav: NavItem[] = [
  { to: '/app/admin', label: 'nav_analytics', icon: LayoutDashboard },
  { to: '/app/admin/users', label: 'nav_users', icon: Users },
  { to: '/app/admin/competencies', label: 'nav_competencies', icon: GraduationCap },
  { to: '/app/admin/audit', label: 'nav_audit', icon: ShieldCheck },
  { to: '/app/admin/ai-operations', label: 'nav_aiOps', icon: BrainCircuit },
  { to: '/app/admin/settings', label: 'settings', icon: Settings2 },
];

function Sidebar({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const groups: { heading: string; items: NavItem[] }[] = [
    { heading: 'nav_learner', items: learner },
    { heading: 'nav_engagement', items: extra },
  ];
  if (user?.roles.includes('trainer')) groups.push({ heading: 'trainer', items: trainerNav });
  if (user?.roles.includes('admin')) groups.push({ heading: 'nav_management', items: adminNav });
  return (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center justify-between px-5 py-5">
        <NavLink to="/" className="flex items-center gap-2.5" onClick={onClose}>
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-700 text-white"><BrainCircuit className="h-5 w-5" /></span>
          <span><span className="block text-sm font-bold text-slate-900">{t('appShort')}</span><span className="block text-[10px] uppercase tracking-widest text-brand-700">2.0</span></span>
        </NavLink>
        <button className="lg:hidden" onClick={onClose} aria-label={t('close')}><X className="h-5 w-5" /></button>
      </div>
      <nav className="cc-scroll flex-1 overflow-y-auto px-3 pb-6" aria-label={t('nav_dashboard')}>
        {groups.map((g) => (
          <div key={g.heading} className="mb-4">
            <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{t(g.heading)}</p>
            {g.items.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/app'} onClick={onClose}
                className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${isActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-slate-600 hover:bg-slate-50'}`}>
                <Icon className="h-4 w-4 shrink-0" />{t(label)}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}

export function AppShell() {
  const { t } = useTranslation();
  const { user, logout, config } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: notifications } = useQuery({ queryKey: ['notifications'], queryFn: endpoints.notifications, refetchInterval: 60_000 });
  const unread = notifications?.unread_count || 0;
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden lg:block"><div className="fixed inset-y-0 left-0 z-30"><Sidebar onClose={() => setOpen(false)} /></div></div>
      {open && <div className="fixed inset-0 z-40 flex lg:hidden"><div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} /><div className="relative h-full"><Sidebar onClose={() => setOpen(false)} /></div></div>}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label={t('open')}><Menu className="h-5 w-5" /></button>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {config?.demo_enabled && <Badge tone="warning">{t('demoBadge')}</Badge>}
            <span className="hidden truncate text-xs text-slate-500 sm:block">{t('syntheticNote')}</span>
          </div>
          <LanguageSelector compact />
          <NavLink to="/app/notifications" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={t('nav_notifications')}>
            <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
          </NavLink>
          <NavLink to="/app/profile" className="hidden items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100 sm:flex">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">{user?.full_name?.slice(0, 2).toUpperCase()}</span>
            <span className="max-w-[140px] truncate text-sm font-medium text-slate-700">{user?.full_name}</span>
          </NavLink>
          <Button variant="ghost" size="icon" aria-label={t('logout')} onClick={async () => { await logout(); navigate('/login'); }}><LogOut className="h-4 w-4" /></Button>
        </header>
        <main className="cc-fade mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8"><Outlet /></main>
        <footer className="border-t border-slate-200 bg-white px-6 py-3 text-center text-xs text-slate-400">
          {t('appName')} · {t('footer_rights')}
        </footer>
      </div>
    </div>
  );
}
