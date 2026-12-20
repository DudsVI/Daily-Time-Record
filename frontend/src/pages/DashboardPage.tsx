import { Building2, CalendarCheck, FileText } from 'lucide-react'

const quickActions = [
  {
    title: 'Student Profile',
    description: 'Add your personal and school information.',
    icon: UserRound,
  },
  {
    title: 'Daily Attendance',
    description: 'Record time-in, time-out, and breaks.',
    icon: CalendarCheck,
  },
  {
    title: 'Company Information',
    description: 'Add your OJT company and supervisor.',
    icon: Building2,
  },
  {
    title: 'DTR Report',
    description: 'Generate a report for a selected month.',
    icon: FileText,
  },
] as const

import { UserRound } from 'lucide-react'

export function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">Dashboard</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          OJT DTR Management
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
          Use the navigation to manage your profile, company, attendance,
          summaries, and DTR reports.
        </p>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        {quickActions.map(({ title, description, icon: Icon }) => (
          <article
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Icon size={20} />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-950">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {description}
            </p>
          </article>
        ))}
      </section>
    </div>
  )
}
