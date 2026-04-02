import { useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine
} from 'recharts'

const ALL_METRICS = [
  { key: 'blood_pressure_systolic',  name: 'BP Systolic',  color: '#ef4444', unit: 'mmHg', normal: [90, 120] },
  { key: 'blood_pressure_diastolic', name: 'BP Diastolic', color: '#f97316', unit: 'mmHg', normal: [60, 80]  },
  { key: 'heart_rate',               name: 'Heart Rate',   color: '#a855f7', unit: 'bpm',  normal: [60, 100] },
  { key: 'blood_sugar',              name: 'Blood Sugar',  color: '#3b82f6', unit: 'mg/dL',normal: [70, 100] },
  { key: 'bmi',                      name: 'BMI',          color: '#10b981', unit: 'kg/m²',normal: [18.5, 25]},
  { key: 'cholesterol',              name: 'Cholesterol',  color: '#06b6d4', unit: 'mg/dL',normal: [0, 200]  },
  { key: 'risk_score',               name: 'Risk Score',   color: '#e11d48', unit: '/100', normal: [0, 35]   },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs">
      <div className="font-semibold text-slate-600 mb-2">{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-600">{p.name}:</span>
          <span className="font-bold text-slate-800">{p.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function TrendGraph({ records }) {
  const [selected, setSelected] = useState(['blood_pressure_systolic', 'blood_pressure_diastolic', 'heart_rate'])

  if (!records?.length) return (
    <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2">
      <div className="text-3xl">📊</div>
      <div className="text-sm font-medium">No data yet</div>
      <div className="text-xs">Add health records to see trends over time</div>
    </div>
  )

  const data = records.map(r => ({
    ...r,
    date: new Date(r.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }))

  const toggleMetric = (key) => {
    setSelected(prev =>
      prev.includes(key)
        ? prev.length > 1 ? prev.filter(k => k !== key) : prev
        : [...prev, key]
    )
  }

  const activeMetrics = ALL_METRICS.filter(m => selected.includes(m.key))

  return (
    <div className="space-y-4">
      {/* Metric selector */}
      <div className="flex flex-wrap gap-2">
        {ALL_METRICS.map(m => {
          const isOn = selected.includes(m.key)
          return (
            <button key={m.key} onClick={() => toggleMetric(m.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                isOn ? 'text-white border-transparent shadow-sm' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
              }`}
              style={isOn ? { background: m.color, borderColor: m.color } : {}}>
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: isOn ? 'white' : m.color }} />
              {m.name}
            </button>
          )
        })}
      </div>

      {/* Chart */}
      <div className="bg-slate-50 rounded-xl p-3">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={data} margin={{ top: 10, right: 15, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            {activeMetrics.map(m => (
              <Line key={m.key} type="monotone" dataKey={m.key} name={m.name}
                stroke={m.color} strokeWidth={2.5}
                dot={{ r: 4, strokeWidth: 2, fill: 'white', stroke: m.color }}
                activeDot={{ r: 6, strokeWidth: 0, fill: m.color }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Normal ranges reference */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {activeMetrics.map(m => (
          <div key={m.key} className="bg-white border border-slate-100 rounded-lg p-2.5">
            <div className="text-xs font-medium text-slate-600 mb-0.5">{m.name}</div>
            <div className="text-xs text-slate-400">Normal: {m.normal[0]}–{m.normal[1]} {m.unit}</div>
            {records.length > 0 && (() => {
              const vals = records.map(r => r[m.key]).filter(Boolean)
              const latest = vals.at(-1)
              const isNormal = latest >= m.normal[0] && latest <= m.normal[1]
              return latest != null ? (
                <div className={`text-xs font-semibold mt-1 ${isNormal ? 'text-emerald-600' : 'text-red-500'}`}>
                  Latest: {latest} {isNormal ? '✓' : '⚠️'}
                </div>
              ) : null
            })()}
          </div>
        ))}
      </div>
    </div>
  )
}
