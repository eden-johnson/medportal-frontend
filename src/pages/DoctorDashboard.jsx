import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import DataEntryForm from '../components/DataEntryForm'
import TrendGraph from '../components/TrendGraph'
import PDFUpload from '../components/PDFUpload'
import RiskScore from '../components/RiskScore'
import PatientRequests from '../components/PatientRequests'
import ProfilePage from './ProfilePage'
import {
  Users, ChevronRight, ArrowLeft, Activity, AlertTriangle,
  ShieldCheck, TrendingUp, Search, FileText, ClipboardList,
  LogOut, Stethoscope, Bell, Calendar, Hash, Link
} from 'lucide-react'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

function StatCard({ icon: Icon, label, value, sub, color, bg }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
          <Icon size={18} className={color} />
        </div>
        {sub && <span className="text-xs text-slate-400">{sub}</span>}
      </div>
      <div className="text-2xl font-bold text-slate-800 mb-0.5">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  )
}

export default function DoctorDashboard() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [patientRecords, setPatientRecords] = useState([])
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [loading, setLoading] = useState(true)
  const [doctorNote, setDoctorNote] = useState('')
  const [notesSaved, setNotesSaved] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)

  const fetchPatients = async () => {
    setLoading(true)
    const { data: reqs } = await supabase
      .from('doctor_patient_requests')
      .select('patient_id')
      .eq('doctor_id', user.id)
      .eq('status', 'accepted')

    if (!reqs || reqs.length === 0) { setPatients([]); setLoading(false); return }

    const patientIds = reqs.map(r => r.patient_id)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, email, role')
      .in('id', patientIds)

    if (!profiles || profiles.length === 0) { setPatients([]); setLoading(false); return }

    const enriched = await Promise.all(profiles.map(async p => {
      const { data: recs } = await supabase.from('health_records').select('*')
        .eq('patient_id', p.id).order('recorded_at', { ascending: false })
      return { ...p, records: recs || [], latest: recs?.[0] || null }
    }))
    setPatients(enriched)
    setLoading(false)
  }

  const fetchPendingCount = async () => {
    const { data } = await supabase
      .from('doctor_patient_requests')
      .select('id')
      .eq('doctor_id', user.id)
      .eq('status', 'pending')
    setPendingCount(data?.length || 0)
  }

  const fetchPatientRecords = async (id) => {
    const { data } = await supabase.from('health_records').select('*')
      .eq('patient_id', id).order('recorded_at', { ascending: true })
    setPatientRecords(data || [])
  }

  useEffect(() => { fetchPatients(); fetchPendingCount() }, [])

  const selectPatient = (p) => {
    setSelected(p); fetchPatientRecords(p.id)
    setDoctorNote(''); setNotesSaved(false); setTab('detail')
  }

  const highRisk = patients.filter(p => p.latest?.risk_label === 'High')
  const medRisk  = patients.filter(p => p.latest?.risk_label === 'Medium')
  const lowRisk  = patients.filter(p => p.latest?.risk_label === 'Low')

  const pieData = [
    { name: 'High',    value: highRisk.length, color: '#ef4444' },
    { name: 'Medium',  value: medRisk.length,  color: '#f59e0b' },
    { name: 'Low',     value: lowRisk.length,  color: '#10b981' },
    { name: 'No Data', value: patients.filter(p => !p.latest).length, color: '#cbd5e1' },
  ].filter(d => d.value > 0)

  const barData = patients.filter(p => p.latest?.risk_score != null)
    .map(p => ({ name: p.name.split(' ')[0], score: p.latest.risk_score }))

  const filtered = patients
    .filter(p => p.name?.toLowerCase().includes(search.toLowerCase()) || p.email?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'risk') return (b.latest?.risk_score || 0) - (a.latest?.risk_score || 0)
      if (sortBy === 'date') return new Date(b.latest?.recorded_at || 0) - new Date(a.latest?.recorded_at || 0)
      return a.name?.localeCompare(b.name)
    })

  const navItems = [
    { key: 'dashboard', icon: Activity,       label: 'Overview' },
    { key: 'patients',  icon: Users,          label: 'My Patients' },
    { key: 'requests',  icon: Link,           label: 'Patient Requests', badge: pendingCount },
    { key: 'alerts',    icon: AlertTriangle,  label: 'High Risk Alerts' },
    { key: 'analytics', icon: TrendingUp,     label: 'Analytics' },
    { key: 'profile',   icon: FileText,       label: 'My Profile' },
  ]

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <div className="w-60 min-h-screen flex flex-col shrink-0" style={{ background: '#0f1923' }}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center">
            <Stethoscope size={16} className="text-white" />
          </div>
          <div>
            <div className="text-white font-semibold text-sm">MedPortal</div>
            <div className="text-sky-400 text-xs">Doctor Console</div>
          </div>
        </div>
        <div className="px-4 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {profile?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div className="text-white text-sm font-medium truncate max-w-[120px]">{profile?.name}</div>
              <div className="text-slate-400 text-xs">Physician</div>
            </div>
          </div>
          {profile?.doctor_code && (
            <div className="mt-3 font-mono text-xs bg-white/10 px-3 py-2 rounded-lg tracking-widest text-sky-300 text-center">
              {profile.doctor_code}
            </div>
          )}
          <div className="text-xs text-slate-500 text-center mt-1">Share this code with patients</div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = (tab === 'detail' ? 'patients' : tab) === item.key
            return (
              <button key={item.key} onClick={() => { setTab(item.key); setSelected(null) }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                  isActive ? 'bg-sky-500 text-white font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}>
                <Icon size={15} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge > 0 && (
                  <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">{item.badge}</span>
                )}
              </button>
            )
          })}
        </nav>
        <div className="px-3 py-4 border-t border-white/10">
          <button onClick={async () => { await supabase.auth.signOut() }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all">
            <LogOut size={15} />Sign Out
          </button>
        </div>
      </div>

      <main className="flex-1 overflow-auto" style={{ background: '#f8fafc' }}>

        {/* OVERVIEW */}
        {tab === 'dashboard' && (
          <div className="p-8 animate-fade-in">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="font-display text-3xl font-semibold text-slate-800">Clinical Overview</h1>
                <p className="text-slate-500 mt-1">{new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
              </div>
              {highRisk.length > 0 && (
                <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-100 rounded-xl">
                  <AlertTriangle size={15} className="text-red-500" />
                  <span className="text-sm font-medium text-red-700">{highRisk.length} High Risk Patient{highRisk.length !== 1 ? 's' : ''}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard icon={Users}         label="My Patients"    value={patients.length}   bg="bg-blue-50"    color="text-blue-500" />
              <StatCard icon={AlertTriangle} label="High Risk"      value={highRisk.length}   bg="bg-red-50"     color="text-red-500"   sub="urgent" />
              <StatCard icon={Activity}      label="Medium Risk"    value={medRisk.length}    bg="bg-amber-50"   color="text-amber-500" />
              <StatCard icon={ShieldCheck}   label="Low Risk"       value={lowRisk.length}    bg="bg-emerald-50" color="text-emerald-500" />
            </div>

            {patients.length === 0 ? (
              <div className="card p-12 text-center">
                <Users size={36} className="mx-auto mb-3 text-slate-300" />
                <div className="font-semibold text-slate-600 mb-1">No patients yet</div>
                <div className="text-sm text-slate-400 mb-4">Your doctor code is <span className="font-mono font-bold text-sky-600">{profile?.doctor_code}</span></div>
                <div className="text-sm text-slate-400">Share it with your patients so they can send you a connection request.</div>
                <button onClick={() => setTab('requests')} className="mt-4 px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-medium">View Requests</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="card p-5">
                  <h2 className="font-semibold text-slate-700 mb-4">Risk Distribution</h2>
                  {pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                          {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip formatter={(v, n) => [v + ' patients', n]} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No data yet</div>}
                </div>
                <div className="card p-5">
                  <h2 className="font-semibold text-slate-700 mb-4">Patient Risk Scores</h2>
                  {barData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={barData} margin={{ top:5, right:10, bottom:5, left:-10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{ fontSize:11, fill:'#94a3b8' }} />
                        <YAxis domain={[0,100]} tick={{ fontSize:11, fill:'#94a3b8' }} />
                        <Tooltip />
                        <Bar dataKey="score" name="Risk Score" radius={[4,4,0,0]}>
                          {barData.map((e, i) => <Cell key={i} fill={e.score >= 65 ? '#ef4444' : e.score >= 35 ? '#f59e0b' : '#10b981'} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No data yet</div>}
                </div>
              </div>
            )}

            {highRisk.length > 0 && (
              <div className="card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle size={16} className="text-red-500" />
                  <h2 className="font-semibold text-slate-700">Urgent — High Risk Patients</h2>
                </div>
                <div className="space-y-2">
                  {highRisk.map(p => (
                    <div key={p.id} onClick={() => selectPatient(p)}
                      className="flex items-center gap-4 p-3 bg-red-50 border border-red-100 rounded-xl cursor-pointer hover:bg-red-100 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-red-200 flex items-center justify-center text-red-700 font-bold text-sm">{p.name[0]}</div>
                      <div className="flex-1">
                        <div className="font-medium text-slate-800 text-sm">{p.name}</div>
                        <div className="text-xs text-slate-500">{p.email}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-red-600">{p.latest?.risk_score}</div>
                        <div className="text-xs text-red-400">risk score</div>
                      </div>
                      <ChevronRight size={14} className="text-red-300" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PATIENTS */}
        {tab === 'patients' && !selected && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">My Patients</h1>
            <p className="text-slate-500 mb-6">{patients.length} connected patients</p>

            {patients.length === 0 ? (
              <div className="card p-12 text-center">
                <Users size={36} className="mx-auto mb-3 text-slate-300" />
                <div className="font-semibold text-slate-600 mb-1">No patients connected yet</div>
                <div className="text-sm text-slate-400 mb-4">Share your code <span className="font-mono font-bold text-sky-600">{profile?.doctor_code}</span> with your patients</div>
                <button onClick={() => setTab('requests')} className="px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-medium">Check Requests</button>
              </div>
            ) : (
              <>
                <div className="flex gap-3 mb-5">
                  <div className="flex-1 relative">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search patients..."
                      className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 bg-white" />
                  </div>
                  <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none bg-white text-slate-600">
                    <option value="name">Sort: Name</option>
                    <option value="risk">Sort: Risk Score</option>
                    <option value="date">Sort: Last Check</option>
                  </select>
                </div>
                <div className="card overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        {['Patient','Email','Risk Level','Score','Last Check','Records',''].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={7} className="text-center py-10 text-slate-400">Loading...</td></tr>
                      ) : filtered.map(p => (
                        <tr key={p.id} onClick={() => selectPatient(p)} className="border-b border-slate-50 hover:bg-sky-50 cursor-pointer transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center text-white font-bold text-xs">{p.name?.[0]}</div>
                              <span className="font-medium text-slate-800">{p.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{p.email}</td>
                          <td className="px-4 py-3">
                            {p.latest?.risk_label
                              ? <span className={`px-2.5 py-1 rounded-full text-xs font-semibold risk-${p.latest.risk_label.toLowerCase()}`}>{p.latest.risk_label}</span>
                              : <span className="text-slate-300 text-xs">No data</span>}
                          </td>
                          <td className="px-4 py-3"><span className="font-bold text-slate-700">{p.latest?.risk_score ?? '—'}</span>{p.latest?.risk_score != null && <span className="text-slate-400 text-xs">/100</span>}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{p.latest ? new Date(p.latest.recorded_at).toLocaleDateString() : '—'}</td>
                          <td className="px-4 py-3"><span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs">{p.records.length}</span></td>
                          <td className="px-4 py-3"><ChevronRight size={14} className="text-slate-300" /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* PATIENT DETAIL */}
        {tab === 'detail' && selected && (
          <div className="animate-fade-in">
            <div className="bg-white border-b border-slate-100 px-8 py-4 flex items-center gap-4 sticky top-0 z-10">
              <button onClick={() => { setTab('patients'); setSelected(null) }} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mr-2">
                <ArrowLeft size={15} /> Back
              </button>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold">{selected.name?.[0]}</div>
              <div>
                <div className="font-semibold text-slate-800">{selected.name}</div>
                <div className="text-xs text-slate-400">{selected.email}</div>
              </div>
              {selected.latest?.risk_label && (
                <span className={`ml-4 px-3 py-1 rounded-full text-xs font-semibold risk-${selected.latest.risk_label.toLowerCase()}`}>{selected.latest.risk_label} Risk</span>
              )}
              <div className="ml-auto flex items-center gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1"><Hash size={12} />{patientRecords.length} records</span>
                <span className="flex items-center gap-1"><Calendar size={12} />{selected.latest ? 'Last: ' + new Date(selected.latest.recorded_at).toLocaleDateString() : 'No records'}</span>
              </div>
            </div>
            <div className="p-8">
              {patientRecords.length > 0 && (() => {
                const l = patientRecords.at(-1)
                return (
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
                    {[['BP', `${l.blood_pressure_systolic}/${l.blood_pressure_diastolic}`, 'mmHg'],['Heart Rate', l.heart_rate, 'bpm'],['Blood Sugar', l.blood_sugar, 'mg/dL'],['BMI', l.bmi, 'kg/m²'],['Cholesterol', l.cholesterol, 'mg/dL']].map(([label, val, unit]) => (
                      <div key={label} className="card p-3 text-center">
                        <div className="text-xs text-slate-400 mb-1">{label}</div>
                        <div className="font-bold text-slate-800">{val}</div>
                        <div className="text-xs text-slate-400">{unit}</div>
                      </div>
                    ))}
                  </div>
                )
              })()}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="card p-5">
                  <h2 className="font-semibold text-slate-700 mb-3">Current Risk</h2>
                  {patientRecords.length > 0
                    ? <RiskScore score={patientRecords.at(-1).risk_score} label={patientRecords.at(-1).risk_label} />
                    : <div className="text-sm text-slate-400 py-4">No records yet</div>}
                  <div className="mt-3 flex gap-2 flex-wrap">
                    {patientRecords.at(-1)?.smoking ? <span className="px-2 py-0.5 bg-orange-50 text-orange-700 text-xs rounded-full">Smoker</span> : null}
                    {patientRecords.at(-1)?.diabetes ? <span className="px-2 py-0.5 bg-red-50 text-red-700 text-xs rounded-full">Diabetic</span> : null}
                    {patientRecords.at(-1)?.family_history ? <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-xs rounded-full">Family History</span> : null}
                  </div>
                </div>
                <div className="card p-5 lg:col-span-2">
                  <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2"><ClipboardList size={15} className="text-sky-500" />Doctor Notes</h2>
                  <textarea value={doctorNote} onChange={e => { setDoctorNote(e.target.value); setNotesSaved(false) }} rows={4}
                    placeholder="Write clinical observations, diagnosis, prescription notes..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none" />
                  <div className="flex items-center gap-3 mt-2">
                    <button onClick={() => setNotesSaved(true)} className="px-4 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-xs font-medium">Save Notes</button>
                    {notesSaved && <span className="text-xs text-emerald-600">✓ Saved</span>}
                  </div>
                </div>
              </div>
              <div className="card p-5 mb-6">
                <h2 className="font-semibold text-slate-700 mb-1 flex items-center gap-2"><TrendingUp size={15} className="text-sky-500" />Health Trends</h2>
                <p className="text-xs text-slate-400 mb-4">{patientRecords.length} data points</p>
                <TrendGraph records={patientRecords} />
              </div>
              <div className="card p-5 mb-6 overflow-x-auto">
                <h2 className="font-semibold text-slate-700 mb-4">Full History</h2>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-400 border-b">
                      {['Date','BP','Heart Rate','Blood Sugar','BMI','Cholesterol','Risk','Notes'].map(h => (
                        <th key={h} className="text-left pb-2 pr-4 font-medium whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...patientRecords].reverse().map(r => (
                      <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="py-2 pr-4 text-slate-500 text-xs whitespace-nowrap">{new Date(r.recorded_at).toLocaleDateString()}</td>
                        <td className="py-2 pr-4 whitespace-nowrap">{r.blood_pressure_systolic}/{r.blood_pressure_diastolic}</td>
                        <td className="py-2 pr-4">{r.heart_rate}</td>
                        <td className="py-2 pr-4">{r.blood_sugar}</td>
                        <td className="py-2 pr-4">{r.bmi}</td>
                        <td className="py-2 pr-4">{r.cholesterol}</td>
                        <td className="py-2 pr-4"><span className={`px-2 py-0.5 rounded-full text-xs font-medium risk-${r.risk_label?.toLowerCase()}`}>{r.risk_label}</span></td>
                        <td className="py-2 pr-4 text-xs text-slate-400 max-w-xs truncate">{r.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-5">
                  <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2"><Activity size={15} className="text-sky-500" />Add New Record</h2>
                  <DataEntryForm patientId={selected.id} onSaved={() => { fetchPatientRecords(selected.id); fetchPatients() }} />
                </div>
                <div className="card p-5">
                  <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2"><FileText size={15} className="text-sky-500" />PDF Reports</h2>
                  <PDFUpload patientId={selected.id} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PATIENT REQUESTS */}
        {tab === 'requests' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Patient Requests</h1>
            <p className="text-slate-500 mb-8">Accept or reject connection requests from patients</p>
            <div className="card p-6 max-w-2xl">
              <PatientRequests onPatientLinked={() => { fetchPatients(); fetchPendingCount() }} />
            </div>
          </div>
        )}

        {/* HIGH RISK ALERTS */}
        {tab === 'alerts' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">High Risk Alerts</h1>
            <p className="text-slate-500 mb-6">Patients requiring immediate attention</p>
            {highRisk.length === 0 ? (
              <div className="card p-12 text-center">
                <ShieldCheck size={40} className="mx-auto mb-3 text-emerald-400" />
                <div className="font-semibold text-slate-700 mb-1">All Clear!</div>
                <div className="text-sm text-slate-400">No high risk patients at this time</div>
              </div>
            ) : (
              <div className="space-y-4">
                {highRisk.map(p => {
                  const l = p.latest
                  return (
                    <div key={p.id} className="card p-5 border-l-4 border-red-500">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-bold text-lg">{p.name[0]}</div>
                          <div>
                            <div className="font-semibold text-slate-800">{p.name}</div>
                            <div className="text-xs text-slate-400">{p.email}</div>
                            <div className="flex gap-2 mt-1.5 flex-wrap">
                              {l?.smoking ? <span className="px-2 py-0.5 bg-orange-50 text-orange-600 text-xs rounded-full">Smoker</span> : null}
                              {l?.diabetes ? <span className="px-2 py-0.5 bg-red-50 text-red-600 text-xs rounded-full">Diabetic</span> : null}
                              {l?.family_history ? <span className="px-2 py-0.5 bg-purple-50 text-purple-600 text-xs rounded-full">Family History</span> : null}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold text-red-600">{l?.risk_score}</div>
                          <div className="text-xs text-slate-400">risk score</div>
                          <button onClick={() => selectPatient(p)} className="mt-2 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs rounded-lg font-medium">View Patient</button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ANALYTICS */}
        {tab === 'analytics' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Analytics</h1>
            <p className="text-slate-500 mb-6">Population health insights</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-5">
                <h2 className="font-semibold text-slate-700 mb-4">Risk Distribution</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} paddingAngle={3} dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`}>
                      {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="card p-5">
                <h2 className="font-semibold text-slate-700 mb-4">Risk Scores by Patient</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={barData} margin={{ top:5, right:10, bottom:20, left:-10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize:10, fill:'#94a3b8' }} angle={-30} textAnchor="end" />
                    <YAxis domain={[0,100]} tick={{ fontSize:11, fill:'#94a3b8' }} />
                    <Tooltip />
                    <Bar dataKey="score" name="Risk Score" radius={[4,4,0,0]}>
                      {barData.map((e, i) => <Cell key={i} fill={e.score >= 65 ? '#ef4444' : e.score >= 35 ? '#f59e0b' : '#10b981'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="card p-5 lg:col-span-2">
                <h2 className="font-semibold text-slate-700 mb-4">Population Summary</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    ['Total Patients', patients.length, 'text-slate-800'],
                    ['Avg Risk Score', patients.filter(p=>p.latest).length ? Math.round(patients.filter(p=>p.latest).reduce((s,p)=>s+p.latest.risk_score,0)/patients.filter(p=>p.latest).length) : '—', 'text-slate-800'],
                    ['Smokers', patients.filter(p=>p.latest?.smoking).length, 'text-orange-600'],
                    ['Diabetic', patients.filter(p=>p.latest?.diabetes).length, 'text-red-600'],
                  ].map(([label, val, color]) => (
                    <div key={label} className="bg-slate-50 rounded-xl p-4 text-center">
                      <div className={`text-3xl font-bold ${color} mb-1`}>{val}</div>
                      <div className="text-xs text-slate-400">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {tab === 'profile' && (
          <div className="p-8 animate-fade-in"><ProfilePage /></div>
        )}

      </main>
    </div>
  )
}
