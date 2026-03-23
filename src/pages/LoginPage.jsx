import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Activity, User, Stethoscope } from 'lucide-react'

export default function LoginPage() {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('patient')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        const data = await login(email, password)
        // fetch profile to get role
        const { supabase } = await import('../lib/supabase')
        const { data: prof } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
        navigate(prof?.role === 'doctor' ? '/doctor' : '/patient')
      } else {
        await register(name, email, password, role)
        navigate(role === 'doctor' ? '/doctor' : '/patient')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)' }}>
      {/* Left Panel */}
      <div className="hidden lg:flex flex-1 flex-col justify-center px-16 text-white">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-sky-500 flex items-center justify-center">
            <Activity size={22} />
          </div>
          <span className="font-display text-2xl font-semibold">MedPortal</span>
        </div>
        <h1 className="font-display text-5xl leading-tight mb-6">
          Intelligent<br />
          <span className="text-sky-400">Health Risk</span><br />
          Prediction
        </h1>
        <p className="text-slate-400 text-lg max-w-md leading-relaxed">
          AI-powered diagnostics for doctors and patients. Track vitals, predict risks, and monitor trends in one unified platform.
        </p>
        <div className="mt-12 grid grid-cols-3 gap-4">
          {[['Risk Scoring', 'Instant predictions'], ['Trend Graphs', 'Vitals over time'], ['PDF Reports', 'Secure uploads']].map(([t, s]) => (
            <div key={t} className="bg-white/5 rounded-xl p-4 border border-white/10">
              <div className="text-sky-400 font-semibold text-sm mb-1">{t}</div>
              <div className="text-slate-400 text-xs">{s}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 animate-fade-in">
          <div className="flex items-center gap-2 mb-6 lg:hidden">
            <Activity size={20} className="text-sky-500" />
            <span className="font-display text-xl font-semibold">MedPortal</span>
          </div>
          <h2 className="text-2xl font-semibold text-slate-800 mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-slate-500 text-sm mb-6">
            {mode === 'login' ? 'Sign in to your health portal' : 'Join MedPortal today'}
          </p>

          {mode === 'register' && (
            <div className="flex gap-3 mb-5">
              {['patient', 'doctor'].map(r => (
                <button key={r} type="button" onClick={() => setRole(r)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 text-sm font-medium transition-all ${
                    role === r ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}>
                  {r === 'patient' ? <User size={14} /> : <Stethoscope size={14} />}
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <Field label="Full Name" value={name} onChange={setName} placeholder="Jane Doe" />
            )}
            <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
            <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
            {error && <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50">
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
              className="text-sky-600 font-medium hover:underline">
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}

function Field({ label, type = 'text', value, onChange, placeholder }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} required
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-400 text-sm" />
    </div>
  )
}
