import { useTranslation } from 'react-i18next';
import {
  CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid,
  PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { Heatmap, HistoryPoint, RadarAxis } from '@/types/api';

export function RadarChartView({ axes }: { axes: RadarAxis[] }) {
  const { t } = useTranslation();
  if (!axes.length) return <p className="p-6 text-sm text-slate-500">{t('noData')}</p>;
  return (
    <div className="h-[320px] w-full" role="img" aria-label={t('twin_radar')}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={axes.map((a) => ({ subject: a.skill, current: a.current, target: a.target }))} outerRadius="72%">
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569' }} />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
          <Radar name={t('current')} dataKey="current" stroke="#0d9488" fill="#14b8a6" fillOpacity={0.45} />
          <Radar name={t('target')} dataKey="target" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.08} />
          <Legend /><Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreHistoryChart({ points }: { points: HistoryPoint[] }) {
  const { t } = useTranslation();
  const data = [...points].reverse().slice(-30).map((p) => ({
    label: p.recorded_at ? new Date(p.recorded_at).toLocaleDateString() : '',
    score: p.score, skill: p.skill_name,
  }));
  if (!data.length) return <p className="p-6 text-sm text-slate-500">{t('noData')}</p>;
  return (
    <div className="h-[260px] w-full" role="img" aria-label={t('twin_history')}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
          <Tooltip /><Legend /><Line type="monotone" dataKey="score" name={t('score')} stroke="#0d9488" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReadinessGauge({ value }: { value: number }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-36 w-36 rounded-full" style={{ background: `conic-gradient(#0d9488 ${value}%, #e2e8f0 0)` }}>
        <div className="absolute inset-3 grid place-items-center rounded-full bg-white">
          <div className="text-center"><p className="text-3xl font-bold text-slate-900">{value}%</p><p className="text-[10px] uppercase tracking-wide text-slate-500">{t('stat_readiness')}</p></div>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">{t('common_verifiedOnly')}</p>
    </div>
  );
}

const cellTone: Record<string, string> = {
  strong: 'bg-emerald-100 text-emerald-800', developing: 'bg-sky-100 text-sky-800',
  critical_gap: 'bg-rose-100 text-rose-800', missing_evidence: 'bg-slate-100 text-slate-500',
  needs_refresh: 'bg-amber-100 text-amber-800',
};

export function HeatmapGrid({ data }: { data: Heatmap }) {
  const { t } = useTranslation();
  return (
    <div className="cc-scroll overflow-x-auto">
      <table className="min-w-[700px] w-full border-collapse text-xs">
        <thead><tr><th className="sticky left-0 bg-white px-3 py-2 text-left font-semibold text-slate-600">{t('student')}</th>
          {data.columns.map((c) => <th key={c.skill_id} className="px-2 py-2 text-center font-semibold text-slate-600">{c.skill_name}</th>)}</tr></thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.student_id} className="border-t border-slate-100">
              <td className="sticky left-0 bg-white px-3 py-2 font-medium text-slate-700">{r.student_name}</td>
              {r.cells.map((c) => (
                <td key={c.skill_id} className="px-1 py-1 text-center">
                  <span title={`${c.skill_name}: ${c.score} · ${c.status}`} className={`block rounded px-2 py-2 font-semibold ${cellTone[c.status] || 'bg-slate-100'}`}>
                    {c.evidence_count ? c.score : '—'}{c.freshness && <span className="ml-1 text-[9px]">↻</span>}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
