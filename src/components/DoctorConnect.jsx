import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Stethoscope, Search, CheckCircle, Clock, XCircle, Send, UserCheck, RefreshCw } from 'lucide-react'

export default function DoctorConnect() {
  const { user } = useAuth()
  const [code, setCode] = useState('')
  const [searching, setSearching] = useState(false)
  const [sending, setSending] = useState(false)
  const [foundDoctor, setFoundDoctor] = useState(null)
  const [error, setError] = useState('')
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchRequests = async () => {
    setLoading(true)
    // Step 1: get requests
    const { data: reqs } = await supabase
      .from('doctor_patient_requests')
      .select('id, doctor_id, status, created_at')
      .eq('patient_id', user.id)
      .order('created_at', { ascending: false })

    if (!reqs || reqs.length === 0) { setRequests([]); setLoading(false); return }

    // Step 2: fetch doctor profiles separately
    const doctorIds = reqs.map(r => r.doctor_id)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, email, doctor_code')
      .in('id', doctorIds)

    const profileMap = {}
    profiles?.forEach(p => { profileMap[p.id] = p })

    const enriched = reqs.map(r => ({
      ...r,
      doctor: profileMap[r.doctor_id] || null
    }))

    setRequests(enriched)
    setLoading(false)
  }

  useEffect(() => { fetchRequests() }, [])

  const handleSearch = async (e) => {
    e.preventDefault()
    setSearching(true)
    setError('')
    setFoundDoctor(null)
    try {
      const { data, error: err } = await supabase
        .from('profiles')
        .select('id, name, email, doctor_code')
        .eq('role', 'doctor')
        .eq('doctor_code', code.toUpperCase().trim())
        .single()
      if (err || !data) { setError('No doctor found with that code. Please check and try again.'); return }
      const already = requests.find(r => r.doctor_id === data.id)
      if (already) { setError(`You already have a ${already.status} request with Dr. ${data.name}.`); return }
      setFoundDoctor(data)
    } catch {
      setError('Error searching for doctor.')
    } finally {
      setSearching(false)
    }
  }

  const handleSendRequest = async () => {
    if (!foundDoctor) return
    setSending(true)
    setError('')
    try {
      const { error: err } = await supabase.from('doctor_patient_requests').insert({
        patient_id: user.id,
        doctor_id: foundDoctor.id,
        status: 'pending'
      })
      if (err) throw err
      setFoundDoctor(null)
      setCode('')
      fetchRequests()
    } catch (err) {
      setError(err.message || 'Failed to send request')
    } finally {
      setSending(false)
    }
  }

  const statusConfig = {
    pending:  { icon: Clock,       color: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-200',   label: 'Pending'  },
    accepted: { icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Accepted' },
    rejected: { icon: XCircle,     color: 'text-red-500',     bg: 'bg-red-50',     border: 'border-red-200',     label: 'Rejected' },
  }

  return (
    <div className="space-y-6">
      {/* Search by code */}
      <div className="bg-gradient-to-br from-sky-50 to-blue-50 rounded-2xl border border-sky-100 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center">
            <Stethoscope size={16} className="text-white" />
          </div>
          <div>
            <div className="font-semibold text-slate-800">Connect to a Doctor</div>
            <div className="text-xs text-slate-500">Enter the unique code your doctor gave you</div>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            value={code}
            onChange={e => { setCode(e.target.value.toUpperCase()); setFoundDoctor(null); setError('') }}
            placeholder="e.g. DR7X2KP"
            maxLength={8}
            className="flex-1 px-4 py-2.5 border border-sky-200 rounded-xl text-sm font-mono uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-400 bg-white"
          />
          <button type="submit" disabled={searching || code.length < 6}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-sm font-medium disabled:opacity-40 transition-colors">
            <Search size={14} />
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {error && (
          <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</div>
        )}

        {foundDoctor && (
          <div className="mt-4 bg-white rounded-xl border border-emerald-200 p-4 animate-fade-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold">
                {foundDoctor.name?.[0]}
              </div>
              <div>
                <div className="font-semibold text-slate-800">{foundDoctor.name}</div>
                <div className="text-xs text-slate-400">{foundDoctor.email}</div>
                <div className="text-xs font-mono text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full inline-block mt-0.5">
                  Code: {foundDoctor.doctor_code}
                </div>
              </div>
            </div>
            <button onClick={handleSendRequest} disabled={sending}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50">
              <Send size={14} />
              {sending ? 'Sending...' : 'Send Connection Request'}
            </button>
          </div>
        )}
      </div>

      {/* My requests */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <UserCheck size={14} className="text-sky-500" /> My Doctor Requests
          </h3>
          <button onClick={fetchRequests} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
            <RefreshCw size={12} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-6 text-slate-400 text-sm">
            <div className="w-5 h-5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading...
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl">
            No requests yet. Search for your doctor above!
          </div>
        ) : (
          <div className="space-y-2">
            {requests.map(r => {
              const sc = statusConfig[r.status] || statusConfig.pending
              const Icon = sc.icon
              return (
                <div key={r.id} className={`flex items-center gap-3 p-3 rounded-xl border ${sc.bg} ${sc.border}`}>
                  <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center font-bold text-slate-600 border border-slate-100">
                    {r.doctor?.name?.[0]?.toUpperCase() || 'D'}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-slate-800 text-sm">{r.doctor?.name || 'Doctor'}</div>
                    <div className="text-xs text-slate-400">{r.doctor?.email}</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Requested {new Date(r.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-semibold ${sc.color}`}>
                    <Icon size={13} />
                    {sc.label}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
