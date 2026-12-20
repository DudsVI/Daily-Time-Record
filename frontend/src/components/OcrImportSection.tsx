import axios from 'axios'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { attendanceService } from '../services/attendance.service'
import { documentService } from '../services/document.service'
import {
  ocrFile,
} from '../services/ocr.service'
import {
  parseOcrRows,
  type OcrRow,
} from '../services/ocr-parser'

type OcrImportSectionProps = {
  studentId: string
  onImported: () => void
}

const allowedTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
]

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to process OCR import'
  }

  return error instanceof Error
    ? error.message
    : 'Unable to process OCR import'
}

export function OcrImportSection({
  studentId,
  onImported,
}: OcrImportSectionProps) {
  const [rows, setRows] = useState<OcrRow[]>([])
  const [existingDates, setExistingDates] = useState<Set<string>>(
    new Set(),
  )
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [confirmed, setConfirmed] = useState(false)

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
  }, [studentId])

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
      await documentService.upload(file)
      const text = await ocrFile(file, setProgress)
      const parsedRows = parseOcrRows(text)

      if (!parsedRows.length) {
        throw new Error(
          'No attendance rows were detected. Review the image quality.',
        )
      }

      setRows(parsedRows)
      toast.success('OCR review is ready')
    } catch (error) {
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
        const attendanceMinutes =
          (updated.timeOut ? Number(updated.timeOut.slice(0, 2)) * 60 +
            Number(updated.timeOut.slice(3, 5)) : 0) -
          (updated.timeIn ? Number(updated.timeIn.slice(0, 2)) * 60 +
            Number(updated.timeIn.slice(3, 5)) : 0)
        const breakMinutes =
          updated.breakStart && updated.breakEnd
            ? Number(updated.breakEnd.slice(0, 2)) * 60 +
              Number(updated.breakEnd.slice(3, 5)) -
              (Number(updated.breakStart.slice(0, 2)) * 60 +
                Number(updated.breakStart.slice(3, 5)))
            : 0

        return {
          ...updated,
          renderedMinutes: Math.max(
            0,
            attendanceMinutes - breakMinutes,
          ),
        }
      }),
    )
  }

  async function importRows() {
    const importableRows = rows.filter(
      (row) =>
        row.workDate &&
        row.timeIn &&
        row.timeOut &&
        !existingDates.has(row.workDate),
    )

    if (!importableRows.length) {
      toast.error('No verified rows are available to import')
      return
    }

    try {
      await attendanceService.importOcr(studentId, importableRows)
      setRows([])
      setConfirmed(false)
      onImported()
      toast.success('Verified OCR records imported')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const hasDuplicates = rows.some((row) =>
    existingDates.has(row.workDate),
  )
  const hasImportableRows = rows.some(
    (row) =>
      row.workDate &&
      row.timeIn &&
      row.timeOut &&
      !existingDates.has(row.workDate),
  )

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-950">
        Scan Previous Paper DTR
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Upload a PDF, JPG, JPEG, or PNG. The original file is stored privately,
        and OCR results remain editable until you confirm the import.
      </p>

      <label
        htmlFor="ocrFile"
        className="mt-5 inline-flex cursor-pointer rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
      >
        Choose file or camera
      </label>
      <input
        id="ocrFile"
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        capture="environment"
        className="sr-only"
        disabled={processing}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            void processFile(file)
          }
        }}
      />

      {processing && (
        <p className="mt-4 text-sm text-slate-600">
          Processing OCR... {progress}%
        </p>
      )}

      {rows.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-medium text-slate-700">
            Review and correct every row before importing.
          </p>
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
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr
                    key={`${row.workDate}-${index}`}
                    className={
                      existingDates.has(row.workDate)
                        ? 'border-b border-red-200 bg-red-50'
                        : 'border-b border-slate-100'
                    }
                  >
                    <td className="p-2">
                      <input
                        type="date"
                        value={row.workDate}
                        className="w-36 rounded border border-slate-300 px-2 py-1"
                        onChange={(event) =>
                          updateRow(index, 'workDate', event.target.value)
                        }
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="time"
                        value={row.timeIn}
                        className="w-28 rounded border border-slate-300 px-2 py-1"
                        onChange={(event) =>
                          updateRow(index, 'timeIn', event.target.value)
                        }
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="time"
                        value={row.timeOut}
                        className="w-28 rounded border border-slate-300 px-2 py-1"
                        onChange={(event) =>
                          updateRow(index, 'timeOut', event.target.value)
                        }
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="time"
                        value={row.breakStart}
                        className="w-28 rounded border border-slate-300 px-2 py-1"
                        onChange={(event) =>
                          updateRow(index, 'breakStart', event.target.value)
                        }
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="time"
                        value={row.breakEnd}
                        className="w-28 rounded border border-slate-300 px-2 py-1"
                        onChange={(event) =>
                          updateRow(index, 'breakEnd', event.target.value)
                        }
                      />
                    </td>
                    <td className="p-2">{row.renderedMinutes} min</td>
                    <td className="p-2">
                      <input
                        value={row.remarks}
                        className="w-48 rounded border border-slate-300 px-2 py-1"
                        onChange={(event) =>
                          updateRow(index, 'remarks', event.target.value)
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {hasDuplicates && (
            <p className="mt-4 text-sm text-red-600">
              Duplicate dates are highlighted and will not be imported.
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
            disabled={!confirmed || !hasImportableRows}
            className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void importRows()}
          >
            Import confirmed records
          </button>
        </div>
      )}
    </section>
  )
}
