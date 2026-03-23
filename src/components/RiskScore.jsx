import { ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react'

const CONFIG = {
  Low:    { icon: ShieldCheck, bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', bar: 'bg-emerald-400' },
  Medium: { icon: ShieldAlert, bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   bar: 'bg-amber-400' },
  High:   { icon: ShieldX,     bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-200',     bar: 'bg-red-500' },
}

export default function RiskScore({ score, label }) {
  if (score == null || !label) return null
  const c = CONFIG[label] || CONFIG['Medium']
  const Icon = c.icon
  return (
    <div className={`rounded-xl border ${c.bg} ${c.border} p-4`}>
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center`}>
          <Icon size={18} className={c.text} />
        </div>
        <div>
          <div className={`font-semibold text-sm ${c.text}`}>Risk Level: {label}</div>
          <div className="text-slate-500 text-xs">Score: {score}/100</div>
        </div>
        <div className={`ml-auto text-2xl font-bold ${c.text}`}>{score}</div>
      </div>
      <div className="w-full bg-white rounded-full h-2 border border-slate-100">
        <div className={`h-2 rounded-full transition-all duration-700 ${c.bar}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}
