import axios from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { summaryService } from '../services/summary.service'
import { useAppStore } from '../store/useAppStore'
import type { WeeklySummary } from '../types/summary'

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const today = getLocalDateString()

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to load weekly summary'
  }

  return 'Unable to load weekly summary'
}

export function WeeklyPage() {
  const studentId = useAppStore((state) => state.studentId)
  const [date, setDate] = useState(today)
  const [summary, setSummary] = useState<WeeklySummary | null>(null)
  const [loadedKey, setLoadedKey] = useState('')

  useEffect(() => {
    if (!studentId) {
      return
    }

    let active = true
    const key = `${studentId}:${date}`

    summaryService
      .getWeekly(studentId, date)
      .then((data) => {
        if (active) {
          setSummary(data)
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
  }, [date, studentId])

  const loading =
    studentId !== null && loadedKey !== `${studentId}:${date}`

  if (!studentId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Save the Student Profile first to view weekly summaries.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">
          Weekly Summary
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Rendered OJT Hours
        </h1>
      </div>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <label htmlFor="weekDate" className="text-sm font-medium">
          Select a date in the week
        </label>
        <input
          id="weekDate"
          type="date"
          value={date}
          className="mt-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          onChange={(event) => setDate(event.target.value)}
        />
      </div>

      {loading && (
        <p className="mt-6 text-sm text-slate-600">Loading summary...</p>
      )}

      {!loading && summary && (
        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Week period</p>
            <p className="mt-2 font-semibold text-slate-950">
              {summary.weekStart} to {summary.weekEnd}
            </p>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Rendered hours</p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {summary.totalRenderedHours.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {summary.totalRenderedMinutes} minutes
            </p>
          </article>
        </section>
      )}
    </div>
  )
}
