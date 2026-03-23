import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import DataEntryForm from '../components/DataEntryForm'
import TrendGraph from '../components/TrendGraph'
import PDFUpload from '../components/PDFUpload'
import RiskScore from '../components/RiskScore'
import { Users, ChevronRight, ArrowLeft } from 'lucide-react'

export default function DoctorDashboard() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [patients, setPatients] = useState([])
  const [selected, setSelected] = useState(null)
  const [patientRecords, setPatientRecords] = useState([])

  const fetchPatients = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('role', 'patient')
    if (!data) return
    // fetch latest record per patient
    const enriched = await Promise.all(data.map(async p => {
      const { data: recs } = await supabase.from('health_records').select('risk_score,risk_label,recorded_at')
        .eq('patient_id', p.id).order('recorded_at', { ascending: false }).limit(1)
      return { ...p, latest: recs?.[0] || null }
    }))
    setPatients(enriched)
  }

  const fetchPatientRecords = async (id) => {
    const { data } = await supabase.from('health_records').select('*')
      .eq('patient_id', id).order('recorded_at', { ascending: true })
    setPatientRecords(data || [])
  }

  useEffect(() => { fetchPatients() }, [])

  const selectPatient = (p) => { setSelected(p); fetchPatientRecords(p.id); setTab('detail') }

  return (
    <div className="flex min-h-screen">
      <Sidebar active={tab === 'detail' ? 'patients' : tab} onNav={t => { setTab(t); setSelected(null) }} />
      <main className="flex-1 bg-slate-50 p-8 overflow-auto">

        {tab === 'dashboard' && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Doctor Dashboard</h1>
            <p className="text-slate-500 mb-8">Welcome, Dr. {profile?.name?.split(' ').slice(-1)}</p>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="card p-5"><div className="text-xs text-slate-400 mb-1">Total Patients</div><div className="text-3xl font-bold text-slate-800">{patients.length}</div></div>
              <div className="card p-5"><div className="text-xs text-slate-400 mb-1">High Risk</div><div className="text-3xl font-bold text-red-600">{patients.filter(p => p.latest?.risk_label === 'High').length}</div></div>
              <div className="card p-5"><div className="text-xs text-slate-400 mb-1">Low Risk</div><div className="text-3xl font-bold text-emerald-600">{patients.filter(p => p.latest?.risk_label === 'Low').length}</div></div>
            </div>
            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-4">Patients</h2>
              <PatientTable patients={patients} onSelect={selectPatient} />
            </div>
          </div>
        )}

        {tab === 'patients' && !selected && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">All Patients</h1>
            <p className="text-slate-500 mb-8">{patients.length} registered</p>
            <div className="card p-5"><PatientTable patients={patients} onSelect={selectPatient} /></div>
          </div>
        )}

        {tab === 'detail' && selected && (
          <div className="animate-fade-in">
            <button onClick={() => { setTab('patients'); setSelected(null) }}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-5">
              <ArrowLeft size={15} /> Back
            </button>
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">{selected.name}</h1>
            <p className="text-slate-500 mb-6">{selected.email}</p>
            {patientRecords.length > 0 && (
              <div className="card p-5 mb-5">
                <h2 className="font-semibold text-slate-700 mb-3">Latest Risk</h2>
                <RiskScore score={patientRecords.at(-1).risk_score} label={patientRecords.at(-1).risk_label} />
              </div>
            )}
            <div className="card p-5 mb-5">
              <h2 className="font-semibold text-slate-700 mb-4">Health Trends</h2>
              <TrendGraph records={patientRecords} />
            </div>
            <div className="card p-5 mb-5">
              <h2 className="font-semibold text-slate-700 mb-4">Add Record</h2>
              <DataEntryForm patientId={selected.id} onSaved={() => fetchPatientRecords(selected.id)} />
            </div>
            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-4">PDF Reports</h2>
              <PDFUpload patientId={selected.id} />
            </div>
          </div>
        )}

        {tab === 'data-entry' && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Add Record</h1>
            <p className="text-slate-500 mb-6">Select a patient below</p>
            <div className="card p-5"><PatientTable patients={patients} onSelect={selectPatient} /></div>
          </div>
        )}
      </main>
    </div>
  )
}

function PatientTable({ patients, onSelect }) {
  if (!patients.length) return (
    <div className="text-center py-8 text-slate-400 text-sm">
      <Users size={28} className="mx-auto mb-2 opacity-40" />No patients yet
    </div>
  )
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-slate-400 border-b">
            {['Name','Email','Risk Level','Score','Last Check',''].map(h => (
              <th key={h} className="text-left pb-2 pr-4 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {patients.map(p => (
            <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer" onClick={() => onSelect(p)}>
              <td className="py-3 pr-4 font-medium text-slate-800">{p.name}</td>
              <td className="py-3 pr-4 text-slate-400 text-xs">{p.email}</td>
              <td className="py-3 pr-4">
                {p.latest?.risk_label
                  ? <span className={`px-2 py-0.5 rounded-full text-xs font-medium risk-${p.latest.risk_label.toLowerCase()}`}>{p.latest.risk_label}</span>
                  : <span className="text-slate-300 text-xs">No data</span>}
              </td>
              <td className="py-3 pr-4 text-slate-600">{p.latest?.risk_score ?? '—'}</td>
              <td className="py-3 pr-4 text-slate-400 text-xs">{p.latest ? new Date(p.latest.recorded_at).toLocaleDateString() : '—'}</td>
              <td className="py-3"><ChevronRight size={14} className="text-slate-300" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
