import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Select } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { language, languages, change } = useLanguage();
  return (
    <label className="flex items-center gap-2">
      {!compact && <Globe className="h-4 w-4 text-slate-500" />}
      <span className="sr-only">{t('language')}</span>
      <Select aria-label={t('language')} value={language} onChange={(e) => change(e.target.value)} className="h-9 w-[110px] py-1 text-xs">
        {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </Select>
    </label>
  );
}
