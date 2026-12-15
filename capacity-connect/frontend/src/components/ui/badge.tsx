import type { ReactNode } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';
const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700', brand: 'bg-brand-50 text-brand-800',
  success: 'bg-emerald-50 text-emerald-700', warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-rose-50 text-rose-700', info: 'bg-sky-50 text-sky-700',
};
export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={twMerge(clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone], className))}>{children}</span>;
}
export function LevelBadge({ level }: { level: string }) {
  const tone: Tone = level.includes('Advanced') ? 'success' : level.includes('Proficient') ? 'brand' :
    level.includes('Developing') ? 'warning' : 'neutral';
  return <Badge tone={tone}>{level}</Badge>;
}
