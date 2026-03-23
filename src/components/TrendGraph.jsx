import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const METRICS = [
  [
    { key: 'blood_pressure_systolic', name: 'BP Systolic', color: '#ef4444' },
    { key: 'blood_pressure_diastolic', name: 'BP Diastolic', color: '#f97316' },
    { key: 'heart_rate', name: 'Heart Rate', color: '#a855f7' },
  ],
  [
    { key: 'blood_sugar', name: 'Blood Sugar', color: '#3b82f6' },
    { key: 'bmi', name: 'BMI', color: '#10b981' },
    { key: 'risk_score', name: 'Risk Score', color: '#e11d48' },
  ]
]

export default function TrendGraph({ records }) {
  if (!records?.length) return (
    <div className="flex items-center justify-center h-40 text-slate-400 text-sm">
      No records yet. Add health data to see trends.
    </div>
  )

  const data = records.map(r => ({
    ...r,
    date: new Date(r.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }))

  return (
    <div className="space-y-6">
      {METRICS.map((group, gi) => (
        <ResponsiveContainer key={gi} width="100%" height={200}>
          <LineChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip contentStyle={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12 }} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            {group.map(m => (
              <Line key={m.key} type="monotone" dataKey={m.key} name={m.name}
                stroke={m.color} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      ))}
    </div>
  )
}
