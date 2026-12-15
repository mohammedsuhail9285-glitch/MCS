import { format, parseISO } from 'date-fns';
import { localeFor } from '@/i18n';

export function formatDate(value: string | null | undefined, language = 'en'): string {
  if (!value) return '—';
  try {
    const d = parseISO(value);
    return new Intl.DateTimeFormat(localeFor(language), { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  } catch { return value; }
}
export function formatNumber(value: number, language = 'en'): string {
  return new Intl.NumberFormat(localeFor(language), { maximumFractionDigits: 1 }).format(value);
}
export function formatBytes(bytes: number, language = 'en'): string {
  if (bytes < 1024) return `${formatNumber(bytes, language)} B`;
  return `${formatNumber(bytes / 1024, language)} KB`;
}
export function shortDate(value: string | null | undefined): string {
  if (!value) return '—';
  try { return format(parseISO(value), 'dd MMM yyyy'); } catch { return value; }
}
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}
