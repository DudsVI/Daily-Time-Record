import {
  Building2,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAppStore } from '../store/useAppStore'
import { useAuthStore } from '../store/useAuthStore'

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Student Profile', to: '/profile', icon: UserRound },
  { label: 'Company Information', to: '/company', icon: Building2 },
  { label: 'Daily Attendance', to: '/attendance', icon: CalendarCheck },
  { label: 'Weekly Summary', to: '/weekly', icon: CalendarDays },
  { label: 'Monthly Summary', to: '/monthly', icon: ChartNoAxesCombined },
  { label: 'DTR Report', to: '/reports/generate', icon: FileText },
  { label: 'Reports History', to: '/reports/history', icon: History },
  { label: 'Settings', to: '/settings', icon: Settings },
] as const

export function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const session = useAuthStore((state) => state.session)

  async function logout() {
    await supabase.auth.signOut()
    useAppStore.getState().clearStudent()
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 transform bg-slate-950 px-4 py-6 text-white transition-transform lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-300">
              OJT DTR
            </p>
            <p className="mt-1 text-lg font-semibold">Management System</p>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="mt-8 space-y-1" aria-label="Main navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {menuOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            aria-label="Open navigation"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} />
          </button>
          <p className="ml-3 text-sm font-semibold text-slate-700 lg:ml-0">
            OJT Daily Time Record
          </p>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">
              {session?.user.email}
            </span>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              onClick={() => void logout()}
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
