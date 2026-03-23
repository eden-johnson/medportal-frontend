import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import DataEntryForm from '../components/DataEntryForm'
import TrendGraph from '../components/TrendGraph'
import PDFUpload from '../components/PDFUpload'
import RiskScore from '../components/RiskScore'
import { Heart, Activity, Droplets, TrendingUp } from 'lucide-react'

export default function PatientDashboard() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [records, setRecords] = useState([])

  const fetchRecords = async () => {
    const { data } = await supabase.from('health_records').select('*')
      .eq('patient_id', user.id).order('recorded_at', { ascending: true })
    setRecords(data || [])
  }

  useEffect(() => { fetchRecords() }, [])

  const latest = records[records.length - 1]

  return (
    <div className="flex min-h-screen">
      <Sidebar active={tab} onNav={setTab} />
      <main className="flex-1 bg-slate-50 p-8 overflow-auto">

        {tab === 'dashboard' && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">
              Good day, {profile?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-slate-500 mb-8">Here's your latest health overview</p>

            {latest ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <StatCard icon={Heart} color="red" label="Blood Pressure" value={`${latest.blood_pressure_systolic}/${latest.blood_pressure_diastolic}`} unit="mmHg" />
                  <StatCard icon={Activity} color="purple" label="Heart Rate" value={latest.heart_rate} unit="bpm" />
                  <StatCard icon={Droplets} color="blue" label="Blood Sugar" value={latest.blood_sugar} unit="mg/dL" />
                  <StatCard icon={TrendingUp} color="green" label="BMI" value={latest.bmi} unit="kg/m²" />
                </div>
                <div className="card p-5 mb-4">
                  <h2 className="font-semibold text-slate-700 mb-3">Latest Risk Assessment</h2>
                  <RiskScore score={latest.risk_score} label={latest.risk_label} />
                </div>
              </>
            ) : (
              <div className="card p-8 text-center text-slate-400">
                <Activity size={32} className="mx-auto mb-3 opacity-40" />
                <p>No health data yet. Add your first record!</p>
                <button onClick={() => setTab('data-entry')} className="mt-3 px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-medium">Add Health Data</button>
              </div>
            )}

            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-1">Recent Records</h2>
              <p className="text-xs text-slate-400 mb-4">{records.length} total entries</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-400 border-b">
                      {['Date','BP','Heart Rate','Blood Sugar','BMI','Risk'].map(h => (
                        <th key={h} className="text-left pb-2 pr-4 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...records].reverse().slice(0, 10).map(r => (
                      <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="py-2 pr-4 text-slate-500 text-xs">{new Date(r.recorded_at).toLocaleDateString()}</td>
                        <td className="py-2 pr-4">{r.blood_pressure_systolic}/{r.blood_pressure_diastolic}</td>
                        <td className="py-2 pr-4">{r.heart_rate}</td>
                        <td className="py-2 pr-4">{r.blood_sugar}</td>
                        <td className="py-2 pr-4">{r.bmi}</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium risk-${r.risk_label?.toLowerCase()}`}>
                            {r.risk_label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'data-entry' && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Add Health Data</h1>
            <p className="text-slate-500 mb-8">Enter your vitals for an instant risk score</p>
            <div className="card p-6"><DataEntryForm onSaved={fetchRecords} /></div>
          </div>
        )}

        {tab === 'trends' && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Health Trends</h1>
            <p className="text-slate-500 mb-8">Your vitals over time</p>
            <div className="card p-6"><TrendGraph records={records} /></div>
          </div>
        )}

        {tab === 'reports' && (
          <div className="animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">PDF Reports</h1>
            <p className="text-slate-500 mb-8">Upload and manage your medical reports</p>
            <div className="card p-6"><PDFUpload /></div>
          </div>
        )}
      </main>
    </div>
  )
}

function StatCard({ icon: Icon, color, label, value, unit }) {
  const colors = { red: 'bg-red-50 text-red-500', purple: 'bg-purple-50 text-purple-500', blue: 'bg-blue-50 text-blue-500', green: 'bg-emerald-50 text-emerald-500' }
  return (
    <div className="card p-4">
      <div className={`w-8 h-8 rounded-lg ${colors[color]} flex items-center justify-center mb-3`}>
        <Icon size={16} />
      </div>
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className="text-xl font-bold text-slate-800">{value} <span className="text-xs font-normal text-slate-400">{unit}</span></div>
    </div>
  )
}
