import axios from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { summaryService } from '../services/summary.service'
import { useAppStore } from '../store/useAppStore'
import type {
  MonthlySummary,
  OverallSummary,
} from '../types/summary'

const now = new Date()
const currentMonth = now.getMonth() + 1
const currentYear = now.getFullYear()

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to load monthly summary'
  }

  return 'Unable to load monthly summary'
}

export function MonthlyPage() {
  const studentId = useAppStore((state) => state.studentId)
  const [month, setMonth] = useState(currentMonth)
  const [year, setYear] = useState(currentYear)
  const [monthly, setMonthly] = useState<MonthlySummary | null>(null)
  const [overall, setOverall] = useState<OverallSummary | null>(null)
  const [loadedKey, setLoadedKey] = useState('')

  useEffect(() => {
    if (!studentId) {
      return
    }

    let active = true
    const key = `${studentId}:${month}:${year}`

    Promise.all([
      summaryService.getMonthly(studentId, month, year),
      summaryService.getOverall(studentId),
    ])
      .then(([monthlyData, overallData]) => {
        if (active) {
          setMonthly(monthlyData)
          setOverall(overallData)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (active) {
          setLoadedKey(key)
        }
      })

    return () => {
      active = false
    }
  }, [month, studentId, year])

  const loading =
    studentId !== null && loadedKey !== `${studentId}:${month}:${year}`

  if (!studentId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Save the Student Profile first to view monthly summaries.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">
          Monthly Summary
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Monthly and Overall OJT Hours
        </h1>
      </div>

      <div className="mt-8 flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="month" className="text-sm font-medium">
            Month
          </label>
          <select
            id="month"
            value={month}
            className="mt-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            onChange={(event) => setMonth(Number(event.target.value))}
          >
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {index + 1}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="year" className="text-sm font-medium">
            Year
          </label>
          <input
            id="year"
            type="number"
            min="1"
            value={year}
            className="mt-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            onChange={(event) => setYear(Number(event.target.value))}
          />
        </div>
      </div>

      {loading && (
        <p className="mt-6 text-sm text-slate-600">Loading summaries...</p>
      )}

      {!loading && monthly && overall && (
        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Monthly rendered hours</p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {monthly.totalRenderedHours.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {monthly.totalRenderedMinutes} minutes
            </p>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Overall rendered hours</p>
            <p className="mt-2 text-3xl font-bold text-slate-950">
              {overall.totalRenderedHours.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              of {overall.requiredOjtHours} required hours
            </p>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:col-span-2">
            <p className="text-sm text-slate-500">
              Remaining required hours
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-600">
              {overall.remainingRequiredHours.toFixed(2)}
            </p>
          </article>
        </section>
      )}
    </div>
  )
}
