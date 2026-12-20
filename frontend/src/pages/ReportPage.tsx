import axios from 'axios'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useState } from 'react'
import { toast } from 'sonner'
import { reportService } from '../services/report.service'
import { useAppStore } from '../store/useAppStore'
import type { DtrReport, ReportSnapshot } from '../types/report'

const now = new Date()
const currentMonth = now.getMonth() + 1
const currentYear = now.getFullYear()

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to generate report'
  }

  return 'Unable to generate report'
}

function downloadPdf(snapshot: ReportSnapshot) {
  const format =
    snapshot.paperSize === 'LEGAL'
      ? 'legal'
      : snapshot.paperSize === 'LETTER'
        ? 'letter'
        : 'a4'
  const doc = new jsPDF({ unit: 'mm', format, orientation: 'portrait' })

  doc.setFontSize(16)
  doc.text('DAILY TIME RECORD', 105, 18, { align: 'center' })
  doc.setFontSize(10)
  doc.text(
    `Reporting period: ${snapshot.reportingPeriodStart} to ${snapshot.reportingPeriodEnd}`,
    105,
    26,
    { align: 'center' },
  )

  doc.text(`Student: ${snapshot.student.fullName}`, 14, 38)
  doc.text(`Student number: ${snapshot.student.studentNumber}`, 14, 44)
  doc.text(`Course/Section: ${snapshot.student.courseSection}`, 14, 50)
  doc.text(`School: ${snapshot.student.schoolName}`, 14, 56)
  doc.text(`Company: ${snapshot.company.companyName}`, 14, 62)
  doc.text(`Department: ${snapshot.company.department}`, 14, 68)
  doc.text(`Supervisor: ${snapshot.company.supervisorName}`, 14, 74)

  autoTable(doc, {
    startY: 82,
    head: [['Date', 'Time-in', 'Time-out', 'Break', 'Rendered']],
    body: snapshot.attendance.map((record) => [
      record.workDate,
      record.timeIn ?? '-',
      record.timeOut ?? '-',
      `${record.breakDurationMinutes} min`,
      `${record.renderedMinutes} min`,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [37, 99, 235] },
  })

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } })
    .lastAutoTable?.finalY ?? 82
  doc.setFontSize(10)
  doc.text(
    `Monthly rendered hours: ${snapshot.monthlySummary.totalRenderedHours.toFixed(2)}`,
    14,
    finalY + 12,
  )
  doc.text(
    `Overall rendered hours: ${snapshot.overallSummary.totalRenderedHours.toFixed(2)}`,
    14,
    finalY + 18,
  )
  doc.text(
    `Remaining required hours: ${snapshot.overallSummary.remainingRequiredHours.toFixed(2)}`,
    14,
    finalY + 24,
  )

  doc.text(snapshot.certificationText, 14, finalY + 34, {
    maxWidth: 180,
  })
  doc.line(14, finalY + 58, 88, finalY + 58)
  doc.line(122, finalY + 58, 196, finalY + 58)
  doc.text('Student Signature', 14, finalY + 64)
  doc.text('Immediate Supervisor Signature', 122, finalY + 64)

  doc.save(
    `DTR-${snapshot.year}-${String(snapshot.month).padStart(2, '0')}.pdf`,
  )
}

export function ReportPage() {
  const studentId = useAppStore((state) => state.studentId)
  const [month, setMonth] = useState(currentMonth)
  const [year, setYear] = useState(currentYear)
  const [report, setReport] = useState<DtrReport | null>(null)
  const [generating, setGenerating] = useState(false)

  async function generate() {
    if (!studentId) {
      return
    }

    setGenerating(true)

    try {
      const generated = await reportService.generate(
        studentId,
        month,
        year,
      )
      setReport(generated)
      toast.success('DTR report generated')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setGenerating(false)
    }
  }

  if (!studentId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Save the Student Profile and Company Information first.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="print:hidden">
        <p className="text-sm font-semibold text-blue-600">
          DTR Report Generator
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Generate Monthly DTR
        </h1>
      </div>

      <div className="mt-8 flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:hidden">
        <div>
          <label htmlFor="reportMonth" className="text-sm font-medium">
            Month
          </label>
          <select
            id="reportMonth"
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
          <label htmlFor="reportYear" className="text-sm font-medium">
            Year
          </label>
          <input
            id="reportYear"
            type="number"
            min="1"
            value={year}
            className="mt-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            onChange={(event) => setYear(Number(event.target.value))}
          />
        </div>
        <button
          type="button"
          disabled={generating}
          className="self-end rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          onClick={() => void generate()}
        >
          {generating ? 'Generating...' : 'Generate report'}
        </button>
      </div>

      {report && (
        <div id="dtr-report" className="mt-8">
          <div className="mb-5 flex gap-3 print:hidden">
            <button
              type="button"
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
              onClick={() => downloadPdf(report.reportSnapshot)}
            >
              Download PDF
            </button>
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700"
              onClick={() => window.print()}
            >
              Print report
            </button>
          </div>

          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:border-0 print:p-0 print:shadow-none">
            <h2 className="text-center text-xl font-bold">
              DAILY TIME RECORD
            </h2>
            <p className="mt-2 text-center text-sm text-slate-600">
              {report.reportSnapshot.reportingPeriodStart} to{' '}
              {report.reportSnapshot.reportingPeriodEnd}
            </p>

            <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Student</dt>
                <dd className="font-medium">
                  {report.reportSnapshot.student.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Student number</dt>
                <dd className="font-medium">
                  {report.reportSnapshot.student.studentNumber}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Course and section</dt>
                <dd className="font-medium">
                  {report.reportSnapshot.student.courseSection}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">School</dt>
                <dd className="font-medium">
                  {report.reportSnapshot.student.schoolName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Company</dt>
                <dd className="font-medium">
                  {report.reportSnapshot.company.companyName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Supervisor</dt>
                <dd className="font-medium">
                  {report.reportSnapshot.company.supervisorName}
                </dd>
              </div>
            </dl>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-left">
                    <th className="py-2">Date</th>
                    <th>Time-in</th>
                    <th>Time-out</th>
                    <th>Break</th>
                    <th>Rendered</th>
                  </tr>
                </thead>
                <tbody>
                  {report.reportSnapshot.attendance.map((record) => (
                    <tr
                      key={record.workDate}
                      className="border-b border-slate-100"
                    >
                      <td className="py-2">{record.workDate}</td>
                      <td>{record.timeIn ?? '-'}</td>
                      <td>{record.timeOut ?? '-'}</td>
                      <td>{record.breakDurationMinutes} min</td>
                      <td>{record.renderedMinutes} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
              <p>
                Monthly: {' '}
                {report.reportSnapshot.monthlySummary.totalRenderedHours.toFixed(2)} hours
              </p>
              <p>
                Overall: {' '}
                {report.reportSnapshot.overallSummary.totalRenderedHours.toFixed(2)} hours
              </p>
              <p>
                Remaining: {' '}
                {report.reportSnapshot.overallSummary.remainingRequiredHours.toFixed(2)} hours
              </p>
            </div>

            <p className="mt-6 text-sm leading-6">
              {report.reportSnapshot.certificationText}
            </p>
            <div className="mt-10 grid gap-10 text-sm sm:grid-cols-2">
              <div className="border-t border-slate-400 pt-2">
                Student Signature
              </div>
              <div className="border-t border-slate-400 pt-2">
                Immediate Supervisor Signature
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  )
}
