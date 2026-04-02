import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { calculateRisk } from '../lib/riskScore'
import { useAuth } from '../context/AuthContext'
import RiskBreakdown from './RiskBreakdown'
import { Save, Loader } from 'lucide-react'

const FIELDS = [
  { key: 'age',                       label: 'Age',          unit: 'yrs'   },
  { key: 'blood_pressure_systolic',   label: 'BP Systolic',  unit: 'mmHg'  },
  { key: 'blood_pressure_diastolic',  label: 'BP Diastolic', unit: 'mmHg'  },
  { key: 'heart_rate',                label: 'Heart Rate',   unit: 'bpm'   },
  { key: 'blood_sugar',               label: 'Blood Sugar',  unit: 'mg/dL' },
  { key: 'bmi',                       label: 'BMI',          unit: 'kg/m²', step: '0.1' },
  { key: 'cholesterol',               label: 'Cholesterol',  unit: 'mg/dL' },
]

const defaultForm = {
  age: '', gender: 'Male',
  blood_pressure_systolic: '', blood_pressure_diastolic: '',
  heart_rate: '', blood_sugar: '', bmi: '', cholesterol: '',
  smoking: 0, diabetes: 0, family_history: 0, notes: ''
}

export default function DataEntryForm({ patientId, onSaved }) {
  const { user } = useAuth()
  const [form, setForm] = useState(defaultForm)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const prediction = calculateRisk(form)
      const record = {
        patient_id: patientId || user.id,
        doctor_id: patientId ? user.id : null,
        age: Number(form.age),
        gender: form.gender,
        blood_pressure_systolic: Number(form.blood_pressure_systolic),
        blood_pressure_diastolic: Number(form.blood_pressure_diastolic),
        heart_rate: Number(form.heart_rate),
        blood_sugar: Number(form.blood_sugar),
        bmi: Number(form.bmi),
        cholesterol: Number(form.cholesterol),
        smoking: form.smoking,
        diabetes: form.diabetes,
        family_history: form.family_history,
        notes: form.notes,
        risk_score: prediction.risk_score,
        risk_label: prediction.risk_label,
      }
      const { error: err } = await supabase.from('health_records').insert(record)
      if (err) throw err
      setResult(prediction)
      setForm(defaultForm)
      if (onSaved) onSaved()
    } catch (err) {
      setError(err.message || 'Failed to save')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vitals grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {FIELDS.map(f => (
            <div key={f.key}>
              <label className="block text-xs font-medium text-slate-500 mb-1">{f.label}</label>
              <div className="flex items-center gap-1">
                <input type="number" step={f.step || 1} value={form[f.key]}
                  onChange={e => set(f.key, e.target.value)} required
                  className="flex-1 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  placeholder="—" />
                <span className="text-xs text-slate-400 whitespace-nowrap">{f.unit}</span>
              </div>
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Gender</label>
            <select value={form.gender} onChange={e => set('gender', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400">
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
        </div>

        {/* Risk toggles */}
        <div className="flex flex-wrap gap-4">
          {[['smoking','🚬 Smoker'],['diabetes','💉 Diabetic'],['family_history','🧬 Family History']].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer select-none">
              <div onClick={() => set(key, form[key] === 1 ? 0 : 1)}
                className={`w-10 h-5 rounded-full transition-colors relative ${form[key] ? 'bg-sky-500' : 'bg-slate-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full shadow absolute top-0.5 transition-transform ${form[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>

        {/* Notes */}
        <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2}
          placeholder="Clinical notes (optional)..."
          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none" />

        {error && <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}

        <button type="submit" disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-medium text-sm transition-colors disabled:opacity-50 shadow-sm shadow-sky-200">
          {loading ? <Loader size={15} className="animate-spin" /> : <Save size={15} />}
          {loading ? 'Analyzing & Saving...' : 'Save & Predict Risk'}
        </button>
      </form>

      {/* Full ML Breakdown */}
      {result && (
        <div className="pt-2">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex-1 h-px bg-slate-100" />
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Risk Analysis Result</span>
            <div className="flex-1 h-px bg-slate-100" />
          </div>
          <RiskBreakdown result={result} />
        </div>
      )}
    </div>
  )
}
