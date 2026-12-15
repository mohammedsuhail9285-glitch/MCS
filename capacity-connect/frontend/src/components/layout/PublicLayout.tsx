import { Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BrainCircuit, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui';
import { LanguageSelector } from './LanguageSelector';
import { useAuth } from '@/features/auth/AuthContext';

export function PublicLayout() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-700 text-white"><BrainCircuit className="h-5 w-5" /></span>
            <span className="text-sm font-bold text-slate-900">{t('appName')}</span>
          </Link>
          <nav className="ml-auto hidden items-center gap-5 text-sm text-slate-600 md:flex" aria-label="Main">
            <Link to="/features" className="hover:text-brand-700">{t('landing_featuresTitle')}</Link>
            <Link to="/how-it-works" className="hover:text-brand-700">{t('landing_howTitle')}</Link>
            <Link to="/about" className="hover:text-brand-700">{t('landing_aboutTitle')}</Link>
            <Link to="/contact" className="hover:text-brand-700">{t('landing_contactTitle')}</Link>
            <Link to="/verify-certificate" className="hover:text-brand-700">{t('landing_verifyTitle')}</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-0"><LanguageSelector compact />
            {user ? <Link to="/app"><Button size="sm">{t('landing_cta')}</Button></Link> :
              <Link to="/login"><Button size="sm" variant="outline"><ChevronLeft className="h-3 w-3" />{t('login_button')}</Button></Link>}
          </div>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
        <p className="font-semibold text-slate-700">{t('appName')}</p>
        <p className="mt-1">{t('footer_rights')}</p>
      </footer>
    </div>
  );
}
