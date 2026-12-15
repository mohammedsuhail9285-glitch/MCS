import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import ta from './ta.json';
import hi from './hi.json';

export const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en-IN' },
  { code: 'ta', label: 'தமிழ்', locale: 'ta-IN' },
  { code: 'hi', label: 'हिन्दी', locale: 'hi-IN' },
] as const;

const saved = localStorage.getItem('cc_language') || 'en';

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ta: { translation: ta }, hi: { translation: hi } },
  lng: saved,
  fallbackLng: 'en',
  keySeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
});

document.documentElement.lang = i18n.language;

export function setLanguage(code: string) {
  localStorage.setItem('cc_language', code);
  void i18n.changeLanguage(code).then(() => { document.documentElement.lang = code; });
}

export function localeFor(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.locale || 'en-IN';
}

export default i18n;
