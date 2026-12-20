import axios from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { attendanceService } from '../services/attendance.service'
import { documentService } from '../services/document.service'
import { ocrFile } from '../services/ocr.service'
import { parseOcrRows, type OcrRow } from '../services/ocr-parser'

type OcrImportSectionProps = {
  studentId: string
  recordsVersion: number
  onImported: () => void
}

const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to process OCR import'
  }

  return error instanceof Error
    ? error.message
    : 'Unable to process OCR import'
}

function toMinutes(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    return null
  }

  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function computeRenderedMinutes(row: Pick<OcrRow, 'timeIn' | 'timeOut' | 'breakStart' | 'breakEnd'>): number {
  const timeIn = toMinutes(row.timeIn)
  const timeOut = toMinutes(row.timeOut)

  if (timeIn === null || timeOut === null || timeOut <= timeIn) {
    return 0
  }

  const breakStart = toMinutes(row.breakStart)
  const breakEnd = toMinutes(row.breakEnd)
  const breakMinutes =
    breakStart !== null && breakEnd !== null && breakEnd > breakStart
      ? breakEnd - breakStart
      : 0

  return Math.max(0, timeOut - timeIn - breakMinutes)
}

function getRowIssue(
  row: OcrRow,
  index: number,
  allRows: OcrRow[],
  existingDates: Set<string>,
): string | null {
  if (!row.workDate) {
    return 'Missing date'
  }

  if (existingDates.has(row.workDate)) {
    return 'Already exists'
  }

  const firstIndex = allRows.findIndex(
    (other) => other.workDate === row.workDate,
  )
  if (firstIndex !== index) {
    return 'Duplicate in table'
  }

  const timeIn = toMinutes(row.timeIn)
  const timeOut = toMinutes(row.timeOut)

  if (timeIn === null || timeOut === null) {
    return 'Missing time'
  }

  if (timeOut <= timeIn) {
    return 'Time-out must be after time-in'
  }

  if ((row.breakStart && !row.breakEnd) || (!row.breakStart && row.breakEnd)) {
    return 'Incomplete break'
  }

  if (row.breakStart && row.breakEnd) {
    const breakStart = toMinutes(row.breakStart)
    const breakEnd = toMinutes(row.breakEnd)

    if (breakStart === null || breakEnd === null || breakEnd <= breakStart) {
      return 'Invalid break'
    }

    if (breakStart < timeIn || breakEnd > timeOut) {
      return 'Break outside shift'
    }
  }

  return null
}

function createEmptyRow(): OcrRow {
  return {
    workDate: '',
    timeIn: '',
    timeOut: '',
    breakStart: '',
    breakEnd: '',
    remarks: '',
    renderedMinutes: 0,
  }
}

export function OcrImportSection({
  studentId,
  recordsVersion,
  onImported,
}: OcrImportSectionProps) {
  const [rows, setRows] = useState<OcrRow[]>([])
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [existingDates, setExistingDates] = useState<Set<string>>(
    new Set(),
  )
  const [processing, setProcessing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [confirmed, setConfirmed] = useState(false)
  const [hasReviewedScan, setHasReviewedScan] = useState(false)

  useEffect(() => {
    let active = true

    attendanceService
      .findMany(studentId)
      .then((records) => {
        if (active) {
          setExistingDates(
            new Set(
              records.map((record) => record.workDate.slice(0, 10)),
            ),
          )
        }
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(getErrorMessage(error))
        }
      })

    return () => {
      active = false
    }
  }, [studentId, recordsVersion])

  async function processFile(file: File) {
    if (!allowedTypes.includes(file.type)) {
      toast.error('Upload a PDF, JPG, JPEG, or PNG file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('The file must be 10 MB or smaller')
      return
    }

    setProcessing(true)
    setProgress(0)
    setConfirmed(false)

    try {
      const text = await ocrFile(file, setProgress)
      const parsedRows = parseOcrRows(text)

      setPendingFile(file)
      setHasReviewedScan(true)

      if (!parsedRows.length) {
        setRows([createEmptyRow()])
        toast.info(
          'No attendance rows were detected. You can add or edit rows manually below, or try a clearer image.',
        )
        return
      }

      setRows(parsedRows)
      toast.success('OCR review is ready')
    } catch (error) {
      setPendingFile(null)
      setHasReviewedScan(false)
      toast.error(getErrorMessage(error))
    } finally {
      setProcessing(false)
    }
  }

  function updateRow(index: number, field: keyof OcrRow, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) => {
        if (rowIndex !== index) {
          return row
        }

        const updated = {
          ...row,
          [field]: value,
        }

        return {
          ...updated,
          renderedMinutes: computeRenderedMinutes(updated),
        }
      }),
    )
  }

  function addRow() {
    setRows((current) => [...current, createEmptyRow()])
    setConfirmed(false)
  }

  function removeRow(index: number) {
    setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))
    setConfirmed(false)
  }

  function clearReview() {
    setRows([])
    setPendingFile(null)
    setConfirmed(false)
    setHasReviewedScan(false)
  }

  const rowIssues = rows.map((row, index) =>
    getRowIssue(row, index, rows, existingDates),
  )
  const importableRows = rows.filter((_, index) => rowIssues[index] === null)
  const hasDuplicates = rowIssues.some(
    (issue) => issue === 'Already exists' || issue === 'Duplicate in table',
  )

  async function importRows() {
    if (!importableRows.length) {
      toast.error('No valid, non-duplicate rows are available to import')
      return
    }

    setImporting(true)

    try {
      await attendanceService.importOcr(studentId, importableRows)

      if (pendingFile) {
        try {
          await documentService.upload(pendingFile)
        } catch {
          toast.warning(
            'Attendance imported, but archiving the original file failed.',
          )
        }
      }

      clearReview()
      onImported()
      toast.success('Verified OCR records imported')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setImporting(false)
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-950">
        Scan Previous Paper DTR
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Upload a PDF, JPG, JPEG, or PNG, or take a photo with your camera. OCR
        results stay editable and are only saved and archived after you confirm.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <label
          htmlFor="ocrFileUpload"
          className="inline-flex cursor-pointer items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Upload File (PDF / Image)
        </label>
        <input
          id="ocrFileUpload"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="sr-only"
          disabled={processing || importing}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) {
              void processFile(file)
            }
          }}
        />

        <label
          htmlFor="ocrCameraCapture"
          className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Take Photo (Camera)
        </label>
        <input
          id="ocrCameraCapture"
          type="file"
          accept="image/jpeg,image/png,image/*"
          capture="environment"
          className="sr-only"
          disabled={processing || importing}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) {
              void processFile(file)
            }
          }}
        />
      </div>

      {pendingFile && (
        <p className="mt-3 text-xs text-slate-500">
          Selected file: {pendingFile.name} (not uploaded until confirmed)
        </p>
      )}

      {processing && (
        <p className="mt-4 text-sm text-slate-600">
          Processing OCR... {progress}%
        </p>
      )}

      {hasReviewedScan && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-700">
              Review and correct every row before importing.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                onClick={addRow}
              >
                + Add row
              </button>
              <button
                type="button"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                onClick={clearReview}
              >
                Discard
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-left">
                  <th className="p-2">Date</th>
                  <th className="p-2">Time in</th>
                  <th className="p-2">Time out</th>
                  <th className="p-2">Break start</th>
                  <th className="p-2">Break end</th>
                  <th className="p-2">Rendered</th>
                  <th className="p-2">Remarks</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const issue = rowIssues[index]
                  return (
                    <tr
                      key={`ocr-row-${index}`}
                      className={
                        issue
                          ? 'border-b border-red-200 bg-red-50'
                          : 'border-b border-slate-100'
                      }
                    >
                      <td className="p-2">
                        <input
                          type="date"
                          value={row.workDate}
                          className="w-36 rounded border border-slate-300 bg-white px-2 py-1"
                          onChange={(event) =>
                            updateRow(index, 'workDate', event.target.value)
                          }
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="time"
                          value={row.timeIn}
                          className="w-28 rounded border border-slate-300 bg-white px-2 py-1"
                          onChange={(event) =>
                            updateRow(index, 'timeIn', event.target.value)
                          }
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="time"
                          value={row.timeOut}
                          className="w-28 rounded border border-slate-300 bg-white px-2 py-1"
                          onChange={(event) =>
                            updateRow(index, 'timeOut', event.target.value)
                          }
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="time"
                          value={row.breakStart}
                          className="w-28 rounded border border-slate-300 bg-white px-2 py-1"
                          onChange={(event) =>
                            updateRow(index, 'breakStart', event.target.value)
                          }
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="time"
                          value={row.breakEnd}
                          className="w-28 rounded border border-slate-300 bg-white px-2 py-1"
                          onChange={(event) =>
                            updateRow(index, 'breakEnd', event.target.value)
                          }
                        />
                      </td>
                      <td className="whitespace-nowrap p-2">
                        {(row.renderedMinutes / 60).toFixed(2)} hrs (
                        {row.renderedMinutes} min)
                      </td>
                      <td className="p-2">
                        <input
                          value={row.remarks}
                          className="w-48 rounded border border-slate-300 bg-white px-2 py-1"
                          onChange={(event) =>
                            updateRow(index, 'remarks', event.target.value)
                          }
                        />
                      </td>
                      <td className="whitespace-nowrap p-2 text-xs">
                        {issue ? (
                          <span className="font-medium text-red-700">
                            {issue}
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-700">
                            Ready
                          </span>
                        )}
                      </td>
                      <td className="p-2">
                        <button
                          type="button"
                          className="text-xs font-medium text-red-600 hover:underline"
                          onClick={() => removeRow(index)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {hasDuplicates && (
            <p className="mt-4 text-sm text-red-600">
              Duplicate dates are highlighted and will be skipped on import.
            </p>
          )}

          <label className="mt-5 flex items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={confirmed}
              className="mt-1"
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            I reviewed the OCR rows and confirm that the information is correct.
          </label>

          <button
            type="button"
            disabled={!confirmed || !importableRows.length || importing}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void importRows()}
          >
            {importing
              ? 'Importing...'
              : `Import confirmed records (${importableRows.length})`}
          </button>
        </div>
      )}
    </section>
  )
}
