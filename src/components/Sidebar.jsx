import { Activity, LayoutDashboard, ClipboardList, TrendingUp, FileText, LogOut, Stethoscope, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_PATIENT = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { key: 'data-entry', icon: ClipboardList, label: 'Add Health Data' },
  { key: 'trends', icon: TrendingUp, label: 'My Trends' },
  { key: 'reports', icon: FileText, label: 'PDF Reports' },
]
const NAV_DOCTOR = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { key: 'patients', icon: Users, label: 'All Patients' },
  { key: 'data-entry', icon: ClipboardList, label: 'Add Record' },
]

export default function Sidebar({ active, onNav }) {
  const { profile, logout } = useAuth()
  const nav = profile?.role === 'doctor' ? NAV_DOCTOR : NAV_PATIENT

  return (
    <div className="w-56 min-h-screen bg-slate-900 flex flex-col text-white shrink-0">
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/10">
        <div className="w-7 h-7 rounded-lg bg-sky-500 flex items-center justify-center">
          <Activity size={14} />
        </div>
        <span className="font-display font-semibold">MedPortal</span>
      </div>
      <div className="px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          {profile?.role === 'doctor'
            ? <Stethoscope size={13} className="text-sky-400" />
            : <Activity size={13} className="text-emerald-400" />}
          <span className="text-xs text-slate-400 capitalize">{profile?.role}</span>
        </div>
        <div className="text-sm font-medium mt-0.5 truncate">{profile?.name}</div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map(item => {
          const Icon = item.icon
          const isActive = active === item.key
          return (
            <button key={item.key} onClick={() => onNav(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                isActive ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}>
              <Icon size={15} />{item.label}
            </button>
          )
        })}
      </nav>
      <div className="px-3 py-4 border-t border-white/10">
        <button onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all">
          <LogOut size={15} />Sign Out
        </button>
      </div>
    </div>
  )
}
