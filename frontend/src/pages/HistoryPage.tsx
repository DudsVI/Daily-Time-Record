import axios from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { reportService } from '../services/report.service'
import { useAppStore } from '../store/useAppStore'
import type { DtrReport } from '../types/report'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to load report history'
  }

  return 'Unable to load report history'
}

export function HistoryPage() {
  const studentId = useAppStore((state) => state.studentId)
  const [reports, setReports] = useState<DtrReport[]>([])
  const [selectedReport, setSelectedReport] = useState<DtrReport | null>(
    null,
  )
  const [loadedStudentId, setLoadedStudentId] = useState<string | null>(
    null,
  )

  useEffect(() => {
    if (!studentId) {
      return
    }

    let active = true

    reportService
      .getHistory(studentId)
      .then((data) => {
        if (active) {
          setReports(data)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (active) {
          setLoadedStudentId(studentId)
        }
      })

    return () => {
      active = false
    }
  }, [studentId])

  const loading = studentId !== null && loadedStudentId !== studentId

  if (!studentId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Save the Student Profile first to view report history.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading report history...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">
          Reports History
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Previously Generated DTR Reports
        </h1>
      </div>

      {reports.length === 0 && (
        <p className="mt-8 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No reports have been generated yet.
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="space-y-3">
          {reports.map((report) => (
            <button
              key={report.id}
              type="button"
              className={`w-full rounded-xl border p-4 text-left ${
                selectedReport?.id === report.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-slate-200 bg-white'
              }`}
              onClick={() => setSelectedReport(report)}
            >
              <p className="font-semibold text-slate-950">
                {report.reportSnapshot.month}/{report.reportSnapshot.year}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {report.totalRenderedMinutes} minutes
              </p>
            </button>
          ))}
        </div>

        {selectedReport && (
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-950">
              DTR Report {selectedReport.reportSnapshot.month}/
              {selectedReport.reportSnapshot.year}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {selectedReport.reportSnapshot.reportingPeriodStart} to{' '}
              {selectedReport.reportSnapshot.reportingPeriodEnd}
            </p>
            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Student</dt>
                <dd className="font-medium">
                  {selectedReport.reportSnapshot.student.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Company</dt>
                <dd className="font-medium">
                  {selectedReport.reportSnapshot.company.companyName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Monthly rendered hours</dt>
                <dd className="font-medium">
                  {selectedReport.reportSnapshot.monthlySummary.totalRenderedHours.toFixed(2)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Remaining required hours</dt>
                <dd className="font-medium">
                  {selectedReport.reportSnapshot.overallSummary.remainingRequiredHours.toFixed(2)}
                </dd>
              </div>
            </dl>
            <p className="mt-6 text-sm leading-6 text-slate-600">
              {selectedReport.reportSnapshot.certificationText}
            </p>
          </article>
        )}
      </div>
    </div>
  )
}
