import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { User, Mail, Shield, Save, Loader, KeyRound, CheckCircle, Stethoscope, Activity } from 'lucide-react'

export default function ProfilePage() {
  const { user, profile } = useAuth()
  const [name, setName] = useState(profile?.name || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  // Password change
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwLoading, setPwLoading] = useState(false)
  const [pwSaved, setPwSaved] = useState(false)
  const [pwError, setPwError] = useState('')

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const { error: err } = await supabase
        .from('profiles')
        .update({ name })
        .eq('id', user.id)
      if (err) throw err
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) { setPwError("Passwords don't match"); return }
    if (newPassword.length < 6) { setPwError("Password must be at least 6 characters"); return }
    setPwLoading(true)
    setPwError('')
    setPwSaved(false)
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword })
      if (err) throw err
      setPwSaved(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setTimeout(() => setPwSaved(false), 3000)
    } catch (err) {
      setPwError(err.message)
    } finally {
      setPwLoading(false)
    }
  }

  const isDoctor = profile?.role === 'doctor'

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <h1 className="font-display text-3xl font-semibold text-slate-800 mb-1">My Profile</h1>
      <p className="text-slate-500 mb-8">Manage your account information</p>

      {/* Profile Card */}
      <div className="card p-6 mb-6">
        {/* Avatar + Role Banner */}
        <div className="flex items-center gap-5 mb-6 pb-6 border-b border-slate-100">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold ${
            isDoctor ? 'bg-gradient-to-br from-sky-400 to-blue-600' : 'bg-gradient-to-br from-emerald-400 to-teal-600'
          }`}>
            {profile?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <div className="font-semibold text-slate-800 text-lg">{profile?.name}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                isDoctor ? 'bg-sky-50 text-sky-700' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {isDoctor ? <Stethoscope size={11} /> : <Activity size={11} />}
                {isDoctor ? 'Doctor' : 'Patient'}
              </span>
              <span className="text-xs text-slate-400">{user?.email}</span>
            </div>
          </div>
        </div>

        {/* Edit Name */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2">
            <User size={15} className="text-sky-500" /> Personal Information
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">Email Address</label>
            <div className="flex items-center gap-2 px-4 py-2.5 border border-slate-100 rounded-xl bg-slate-50 text-sm text-slate-400">
              <Mail size={14} />
              {user?.email}
              <span className="ml-auto text-xs bg-slate-200 text-slate-500 px-2 py-0.5 rounded-full">Read only</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">Role</label>
            <div className="flex items-center gap-2 px-4 py-2.5 border border-slate-100 rounded-xl bg-slate-50 text-sm text-slate-400">
              <Shield size={14} />
              <span className="capitalize">{profile?.role}</span>
              <span className="ml-auto text-xs bg-slate-200 text-slate-500 px-2 py-0.5 rounded-full">Read only</span>
            </div>
          </div>

          {error && <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}

          <button type="submit" disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50">
            {saving ? <Loader size={14} className="animate-spin" /> : saved ? <CheckCircle size={14} /> : <Save size={14} />}
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change Password Card */}
      <div className="card p-6 mb-6">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2">
            <KeyRound size={15} className="text-sky-500" /> Change Password
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">New Password</label>
            <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)}
              placeholder="••••••••" required minLength={6}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1.5">Confirm New Password</label>
            <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••" required
              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
          </div>

          {pwError && <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{pwError}</div>}

          <button type="submit" disabled={pwLoading}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50">
            {pwLoading ? <Loader size={14} className="animate-spin" /> : pwSaved ? <CheckCircle size={14} /> : <KeyRound size={14} />}
            {pwLoading ? 'Updating...' : pwSaved ? 'Password Updated!' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Account Info */}
      <div className="card p-6">
        <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <Shield size={15} className="text-sky-500" /> Account Details
        </h2>
        <div className="space-y-3">
          {[
            ['User ID', user?.id?.slice(0, 18) + '...'],
            ['Account Created', user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'],
            ['Last Sign In', user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-slate-50">
              <span className="text-sm text-slate-500">{label}</span>
              <span className="text-sm font-medium text-slate-700 font-mono">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
