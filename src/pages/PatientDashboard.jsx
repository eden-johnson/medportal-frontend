import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import DataEntryForm from '../components/DataEntryForm'
import TrendGraph from '../components/TrendGraph'
import PDFUpload from '../components/PDFUpload'
import RiskScore from '../components/RiskScore'
import DoctorConnect from '../components/DoctorConnect'
import ProfilePage from './ProfilePage'
import { Heart, Activity, Droplets, TrendingUp, Stethoscope } from 'lucide-react'

export default function PatientDashboard() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [records, setRecords] = useState([])
  const [myDoctor, setMyDoctor] = useState(null)

  const fetchRecords = async () => {
    const { data } = await supabase.from('health_records').select('*')
      .eq('patient_id', user.id).order('recorded_at', { ascending: true })
    setRecords(data || [])
  }

  const fetchMyDoctor = async () => {
    const { data: req } = await supabase
      .from('doctor_patient_requests')
      .select('doctor_id')
      .eq('patient_id', user.id)
      .eq('status', 'accepted')
      .single()
    if (!req) { setMyDoctor(null); return }
    const { data: doc } = await supabase
      .from('profiles')
      .select('id, name, email, doctor_code')
      .eq('id', req.doctor_id)
      .single()
    setMyDoctor(doc || null)
  }

  useEffect(() => { fetchRecords(); fetchMyDoctor() }, [])

  const latest = records[records.length - 1]

  return (
    <div className="flex min-h-screen">
      <Sidebar active={tab} onNav={setTab} />
      <main className="flex-1 bg-slate-50 overflow-auto">

        {tab === 'dashboard' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">
              Good day, {profile?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-slate-500 mb-8">Here's your latest health overview</p>

            {/* My Doctor Banner */}
            {myDoctor ? (
              <div className="mb-6 bg-sky-50 border border-sky-100 rounded-2xl p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold">{myDoctor.name[0]}</div>
                <div>
                  <div className="text-xs text-sky-600 font-medium">Your Doctor</div>
                  <div className="font-semibold text-slate-800">{myDoctor.name}</div>
                  <div className="text-xs text-slate-400">{myDoctor.email}</div>
                </div>
                <div className="ml-auto">
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">✓ Connected</span>
                </div>
              </div>
            ) : (
              <div className="mb-6 bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-center gap-3">
                <Stethoscope size={18} className="text-amber-500" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-slate-700">No doctor connected yet</div>
                  <div className="text-xs text-slate-400">Go to "My Doctor" to connect using your doctor's code</div>
                </div>
                <button onClick={() => setTab('doctor')} className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs rounded-lg font-medium transition-colors">Connect Now</button>
              </div>
            )}

            {latest ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <StatCard icon={Heart}      color="red"    label="Blood Pressure" value={`${latest.blood_pressure_systolic}/${latest.blood_pressure_diastolic}`} unit="mmHg" />
                  <StatCard icon={Activity}   color="purple" label="Heart Rate"      value={latest.heart_rate}   unit="bpm"   />
                  <StatCard icon={Droplets}   color="blue"   label="Blood Sugar"     value={latest.blood_sugar}  unit="mg/dL" />
                  <StatCard icon={TrendingUp} color="green"  label="BMI"             value={latest.bmi}          unit="kg/m²" />
                </div>
                <div className="card p-5 mb-6">
                  <h2 className="font-semibold text-slate-700 mb-3">Latest Risk Assessment</h2>
                  <RiskScore score={latest.risk_score} label={latest.risk_label} />
                </div>
              </>
            ) : (
              <div className="card p-8 text-center text-slate-400 mb-6">
                <Activity size={32} className="mx-auto mb-3 opacity-40" />
                <p className="mb-3">No health data yet. Add your first record!</p>
                <button onClick={() => setTab('data-entry')} className="px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-medium">Add Health Data</button>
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
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium risk-${r.risk_label?.toLowerCase()}`}>{r.risk_label}</span>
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
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Add Health Data</h1>
            <p className="text-slate-500 mb-8">Enter your vitals for an instant risk score</p>
            <div className="card p-6"><DataEntryForm onSaved={fetchRecords} /></div>
          </div>
        )}

        {tab === 'trends' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">Health Trends</h1>
            <p className="text-slate-500 mb-8">Your vitals over time — toggle metrics to compare</p>
            <div className="card p-6"><TrendGraph records={records} /></div>
          </div>
        )}

        {tab === 'reports' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">PDF Reports</h1>
            <p className="text-slate-500 mb-8">Upload and manage your medical reports</p>
            <div className="card p-6"><PDFUpload /></div>
          </div>
        )}

        {tab === 'doctor' && (
          <div className="p-8 animate-fade-in">
            <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">My Doctor</h1>
            <p className="text-slate-500 mb-8">Connect with your doctor using their unique code</p>
            <div className="card p-6 max-w-lg"><DoctorConnect onConnected={fetchMyDoctor} /></div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="p-8 animate-fade-in"><ProfilePage /></div>
        )}
      </main>
    </div>
  )
}

function StatCard({ icon: Icon, color, label, value, unit }) {
  const colors = { red: 'bg-red-50 text-red-500', purple: 'bg-purple-50 text-purple-500', blue: 'bg-blue-50 text-blue-500', green: 'bg-emerald-50 text-emerald-500' }
  return (
    <div className="card p-4">
      <div className={`w-8 h-8 rounded-lg ${colors[color]} flex items-center justify-center mb-3`}><Icon size={16} /></div>
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className="text-xl font-bold text-slate-800">{value} <span className="text-xs font-normal text-slate-400">{unit}</span></div>
    </div>
  )
}
