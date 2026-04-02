import { STATUS_CONFIG, getRiskColor } from '../lib/riskScore'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { ShieldCheck, ShieldAlert, ShieldX, AlertTriangle, CheckCircle } from 'lucide-react'

// ─── Overall Risk Badge ───────────────────────────────────────────────────────
function RiskBadge({ score, label }) {
  const color = getRiskColor(score)
  const Icon = label === 'Low' ? ShieldCheck : label === 'Medium' ? ShieldAlert : ShieldX
  const configs = {
    Low:    { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', bar: 'bg-emerald-400' },
    Medium: { bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   bar: 'bg-amber-400'   },
    High:   { bg: 'bg-red-50',     border: 'border-red-200',     text: 'text-red-700',     bar: 'bg-red-500'     },
  }
  const c = configs[label] || configs['Medium']

  return (
    <div className={`rounded-2xl border-2 ${c.bg} ${c.border} p-5`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl ${c.bg} flex items-center justify-center`}>
            <Icon size={24} className={c.text} />
          </div>
          <div>
            <div className={`font-bold text-lg ${c.text}`}>{label} Risk</div>
            <div className="text-slate-500 text-sm">Overall cardiovascular risk</div>
          </div>
        </div>
        <div className={`text-5xl font-black ${c.text}`}>{score}<span className="text-xl font-normal text-slate-400">/100</span></div>
      </div>
      <div className="w-full bg-white rounded-full h-3 border border-slate-100">
        <div className={`h-3 rounded-full transition-all duration-1000 ${c.bar}`} style={{ width: `${score}%` }} />
      </div>
      <div className="flex justify-between text-xs text-slate-400 mt-1.5">
        <span>0 — Low Risk</span><span>35 — Medium</span><span>65 — High Risk — 100</span>
      </div>
    </div>
  )
}

// ─── Factor Row ───────────────────────────────────────────────────────────────
function FactorRow({ factor }) {
  const c = STATUS_CONFIG[factor.status] || STATUS_CONFIG.normal
  return (
    <div className="flex items-center gap-4 py-3 border-b border-slate-50 last:border-0">
      <div className="text-xl w-8 text-center shrink-0">{factor.icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-medium text-slate-700">{factor.label}</span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">{factor.value}</span>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: c.bg, color: c.textColor }}>
              {c.label}
            </span>
          </div>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-1.5">
          <div className="h-1.5 rounded-full transition-all duration-700" style={{ width: `${factor.score}%`, background: c.color }} />
        </div>
        <div className="text-xs text-slate-400 mt-1">{factor.note}</div>
      </div>
      <div className="text-sm font-bold w-8 text-right shrink-0" style={{ color: c.color }}>{factor.score}</div>
    </div>
  )
}

// ─── Radar Chart ─────────────────────────────────────────────────────────────
function RiskRadar({ factors }) {
  const data = factors.map(f => ({
    subject: f.label.split(' ')[0],
    score: f.score,
    fullMark: 100,
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
        <PolarGrid stroke="#e2e8f0" />
        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#94a3b8' }} />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v) => [v, 'Risk Score']} />
        <Radar name="Risk" dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function RiskBreakdown({ result }) {
  if (!result) return null
  const { risk_score, risk_label, factors, insights, positives } = result

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Overall score */}
      <RiskBadge score={risk_score} label={risk_label} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Factor breakdown */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 mb-3 text-sm">Factor Breakdown</h3>
          <div>
            {factors.map(f => <FactorRow key={f.key} factor={f} />)}
          </div>
        </div>

        {/* Radar + insights */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-semibold text-slate-700 mb-2 text-sm">Risk Profile Radar</h3>
            <RiskRadar factors={factors} />
          </div>

          {/* Warnings */}
          {insights.length > 0 && (
            <div className="card p-4">
              <h3 className="font-semibold text-slate-700 mb-3 text-sm flex items-center gap-2">
                <AlertTriangle size={14} className="text-amber-500" /> Areas of Concern
              </h3>
              <div className="space-y-2">
                {insights.map((ins, i) => (
                  <div key={i} className={`text-xs rounded-lg px-3 py-2 ${
                    ins.type === 'critical' ? 'bg-purple-50 text-purple-800' : 'bg-red-50 text-red-700'
                  }`}>
                    {ins.text}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Positives */}
          {positives.length > 0 && (
            <div className="card p-4">
              <h3 className="font-semibold text-slate-700 mb-3 text-sm flex items-center gap-2">
                <CheckCircle size={14} className="text-emerald-500" /> What's Looking Good
              </h3>
              <div className="space-y-1.5">
                {positives.map((p, i) => (
                  <div key={i} className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">{p}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
