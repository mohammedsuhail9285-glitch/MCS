import { useTranslation } from 'react-i18next';
import { LANGUAGES, localeFor, setLanguage } from '@/i18n';
import { useAuth } from '@/features/auth/AuthContext';
import { endpoints } from '@/services/endpoints';

export function useLanguage() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const change = (code: string) => {
    setLanguage(code);
    if (user) void endpoints.updateMe({ locale: code }).catch(() => undefined);
  };
  return { language: i18n.language, languages: LANGUAGES, locale: localeFor(i18n.language), change };
}
