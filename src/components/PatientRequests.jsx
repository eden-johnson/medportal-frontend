import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { CheckCircle, XCircle, Clock, Bell, RefreshCw } from 'lucide-react'

export default function PatientRequests({ onPatientLinked }) {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(null)

  const fetchRequests = async () => {
    setLoading(true)
    // Step 1: fetch requests for this doctor
    const { data: reqs, error } = await supabase
      .from('doctor_patient_requests')
      .select('id, patient_id, status, created_at')
      .eq('doctor_id', user.id)
      .order('created_at', { ascending: false })

    if (error || !reqs) { setLoading(false); return }

    // Step 2: fetch patient profiles separately
    const patientIds = reqs.map(r => r.patient_id)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, email')
      .in('id', patientIds)

    // Step 3: merge
    const profileMap = {}
    profiles?.forEach(p => { profileMap[p.id] = p })

    const enriched = reqs.map(r => ({
      ...r,
      patient: profileMap[r.patient_id] || null
    }))

    setRequests(enriched)
    setLoading(false)
  }

  useEffect(() => { fetchRequests() }, [])

  const handleAction = async (requestId, status) => {
    setProcessing(requestId)
    const { error } = await supabase
      .from('doctor_patient_requests')
      .update({ status })
      .eq('id', requestId)
    if (!error) {
      await fetchRequests()
      if (status === 'accepted' && onPatientLinked) onPatientLinked()
    }
    setProcessing(null)
  }

  const pending  = requests.filter(r => r.status === 'pending')
  const resolved = requests.filter(r => r.status !== 'pending')

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Bell size={14} className="text-amber-500" />
          Pending Requests
          {pending.length > 0 && (
            <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">{pending.length}</span>
          )}
        </h3>
        <button onClick={fetchRequests} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-400 text-sm">
          <div className="w-5 h-5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          Loading requests...
        </div>
      ) : pending.length === 0 ? (
        <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl">
          <Bell size={24} className="mx-auto mb-2 opacity-30" />
          No pending requests
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map(r => (
            <div key={r.id} className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-sm">
                  {r.patient?.name?.[0]?.toUpperCase() || 'P'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-800">{r.patient?.name || 'Unknown Patient'}</div>
                  <div className="text-xs text-slate-500">{r.patient?.email || 'No email'}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Requested {new Date(r.created_at).toLocaleDateString()}
                  </div>
                </div>
                <Clock size={16} className="text-amber-500 shrink-0" />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleAction(r.id, 'accepted')}
                  disabled={processing === r.id}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                  <CheckCircle size={14} />
                  {processing === r.id ? 'Processing...' : 'Accept'}
                </button>
                <button
                  onClick={() => handleAction(r.id, 'rejected')}
                  disabled={processing === r.id}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white hover:bg-red-50 text-red-500 border border-red-200 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                  <XCircle size={14} />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {resolved.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Previous Requests</h3>
          <div className="space-y-2">
            {resolved.map(r => (
              <div key={r.id} className={`flex items-center gap-3 p-3 rounded-xl border ${
                r.status === 'accepted' ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-100'
              }`}>
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center font-bold text-slate-600 border border-slate-100 text-sm">
                  {r.patient?.name?.[0]?.toUpperCase() || 'P'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-700 text-sm truncate">{r.patient?.name}</div>
                  <div className="text-xs text-slate-400">{r.patient?.email}</div>
                </div>
                <div className={`flex items-center gap-1 text-xs font-semibold ${
                  r.status === 'accepted' ? 'text-emerald-600' : 'text-slate-400'
                }`}>
                  {r.status === 'accepted' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                  {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
