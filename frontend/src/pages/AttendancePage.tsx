import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { OcrImportSection } from '../components/OcrImportSection'
import {
  attendanceService,
  type AttendanceInput,
  type BreakInput,
} from '../services/attendance.service'
import { useAppStore } from '../store/useAppStore'
import type { Attendance } from '../types/attendance'

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format')

const attendanceSchema = z
  .object({
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeIn: timeSchema.optional(),
    timeOut: timeSchema.optional(),
    status: z.enum([
      'PRESENT',
      'ABSENT',
      'INCOMPLETE',
      'HOLIDAY',
      'REST_DAY',
    ]),
    remarks: z.string().trim().max(500).optional(),
  })
  .superRefine((value, context) => {
    if (
      value.status === 'PRESENT' &&
      (!value.timeIn || !value.timeOut)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'PRESENT records require time-in and time-out',
      })
    }
  })

const breakSchema = z
  .object({
    breakStart: timeSchema,
    breakEnd: timeSchema,
  })
  .refine(
    (value) =>
      value.breakEnd > value.breakStart,
    {
      message: 'Break end must be later than break start',
    },
  )

const manualAttendanceSchema = z
  .object({
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeIn: timeSchema,
    timeOut: timeSchema,
    breakStart: timeSchema.optional(),
    breakEnd: timeSchema.optional(),
    remarks: z.string().trim().max(500).optional(),
  })
  .superRefine((value, context) => {
    if (value.timeOut <= value.timeIn) {
      context.addIssue({
        code: 'custom',
        message: 'Time-out must be later than time-in',
      })
    }

    if (
      (value.breakStart && !value.breakEnd) ||
      (!value.breakStart && value.breakEnd)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Enter both break start and break end',
      })
    }

    if (value.breakStart && value.breakEnd) {
      if (value.breakEnd <= value.breakStart) {
        context.addIssue({
          code: 'custom',
          message: 'Break end must be later than break start',
        })
      }

      if (
        value.breakStart < value.timeIn ||
        value.breakEnd > value.timeOut
      ) {
        context.addIssue({
          code: 'custom',
          message: 'Break must fit within attendance time',
        })
      }
    }
  })

type AttendanceFormValues = z.infer<typeof attendanceSchema>
type BreakFormValues = z.infer<typeof breakSchema>
type ManualAttendanceFormValues = z.infer<
  typeof manualAttendanceSchema
>

const today = new Date().toISOString().slice(0, 10)

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to process attendance'
  }

  return 'Unable to process attendance'
}

function currentMonthRange(): { from: string; to: string } {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const from = `${year}-${String(month + 1).padStart(2, '0')}-01`
  const lastDay = new Date(year, month + 1, 0).getDate()
  const to = `${year}-${String(month + 1).padStart(2, '0')}-${String(
    lastDay,
  ).padStart(2, '0')}`

  return { from, to }
}

function formatTime(value: string | null): string {
  if (!value) {
    return '-'
  }

  return value.slice(11, 16)
}

function minutesFromTime(value?: string): number {
  if (!value) {
    return 0
  }

  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function calculateManualRenderedMinutes(
  values: Partial<ManualAttendanceFormValues>,
): number {
  if (!values.timeIn || !values.timeOut) {
    return 0
  }

  const attendanceMinutes =
    minutesFromTime(values.timeOut) - minutesFromTime(values.timeIn)
  const breakMinutes =
    values.breakStart && values.breakEnd
      ? minutesFromTime(values.breakEnd) -
        minutesFromTime(values.breakStart)
      : 0

  return Math.max(0, attendanceMinutes - breakMinutes)
}

function sourceLabel(source: Attendance['source']): string {
  switch (source) {
    case 'MANUAL':
      return 'Manual'
    case 'OCR_IMPORT':
      return 'OCR Import'
    default:
      return 'Online'
  }
}

export function AttendancePage() {
  const studentId = useAppStore((state) => state.studentId)
  const [records, setRecords] = useState<Attendance[]>([])
  const [loadedStudentId, setLoadedStudentId] = useState<string | null>(
    null,
  )
  const [currentTime, setCurrentTime] = useState<Date | null>(null)
  const [addingBreakId, setAddingBreakId] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const attendanceForm = useForm<AttendanceFormValues>({
    resolver: zodResolver(attendanceSchema),
    defaultValues: {
      workDate: today,
      status: 'PRESENT',
    },
  })
  const breakForm = useForm<BreakFormValues>({
    resolver: zodResolver(breakSchema),
  })
  const manualForm = useForm<ManualAttendanceFormValues>({
    resolver: zodResolver(manualAttendanceSchema),
    defaultValues: {
      workDate: today,
    },
  })
  const manualValues = useWatch({
    control: manualForm.control,
  })
  const manualRenderedMinutes =
    calculateManualRenderedMinutes(manualValues)

  useEffect(() => {
    const updateTime = () => setCurrentTime(new Date())
    const interval = window.setInterval(updateTime, 60_000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!studentId) {
      return
    }

    let active = true
    const range = showAll ? null : currentMonthRange()

    attendanceService
      .findMany(studentId, range?.from, range?.to)
      .then((data) => {
        if (active) {
          setRecords(data)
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
  }, [showAll, studentId])

  const loading = studentId !== null && loadedStudentId !== studentId

  async function onQuickAction(action: 'TIME_IN' | 'TIME_OUT') {
    try {
      const result = await attendanceService.quickAction(action)
      setRecords((current) => {
        const withoutExisting = current.filter(
          (record) => record.id !== result.attendance.id,
        )

        return [...withoutExisting, result.attendance].sort((a, b) =>
          a.workDate.localeCompare(b.workDate),
        )
      })

      if (result.changed) {
        toast.success(
          action === 'TIME_IN'
            ? 'Time-in recorded'
            : 'Time-out recorded',
        )
      } else {
        toast.info(
          action === 'TIME_IN'
            ? 'Time-in was already recorded'
            : 'Time-out was already recorded',
        )
      }

    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  async function onManualCreate(values: ManualAttendanceFormValues) {
    if (!studentId) {
      return
    }

    try {
      const input: AttendanceInput = {
        workDate: values.workDate,
        timeIn: values.timeIn,
        timeOut: values.timeOut,
        status: 'PRESENT',
        remarks: values.remarks || undefined,
        source: 'MANUAL',
        breaks:
          values.breakStart && values.breakEnd
            ? [
                {
                  breakStart: values.breakStart,
                  breakEnd: values.breakEnd,
                },
              ]
            : undefined,
      }
      const created = await attendanceService.create(studentId, input)
      setRecords((current) =>
        [...current.filter((record) => record.id !== created.id), created].sort(
          (a, b) => a.workDate.localeCompare(b.workDate),
        ),
      )
      setShowAll(true)
      manualForm.reset({ workDate: values.workDate })
      toast.success('Previous attendance saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  async function onCreate(values: AttendanceFormValues) {
    if (!studentId) {
      return
    }

    try {
      const input: AttendanceInput = {
        workDate: values.workDate,
        status: values.status,
        remarks: values.remarks || undefined,
        timeIn: values.timeIn || undefined,
        timeOut: values.timeOut || undefined,
      }
      const created = await attendanceService.create(studentId, input)
      setRecords((current) =>
        [...current, created].sort((a, b) =>
          a.workDate.localeCompare(b.workDate),
        ),
      )
      attendanceForm.reset({
        workDate: values.workDate,
        status: 'PRESENT',
      })
      toast.success('Attendance record saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  async function onDelete(id: string) {
    try {
      await attendanceService.delete(id)
      setRecords((current) =>
        current.filter((record) => record.id !== id),
      )
      toast.success('Attendance record deleted')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  async function onAddBreak(
    attendanceId: string,
    values: BreakFormValues,
  ) {
    try {
      const input: BreakInput = values
      await attendanceService.createBreak(attendanceId, input)
      const refreshed = await attendanceService.getById(attendanceId)
      setRecords((current) =>
        current.map((record) =>
          record.id === attendanceId ? refreshed : record,
        ),
      )
      setAddingBreakId(null)
      breakForm.reset()
      toast.success('Break record saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  async function onDeleteBreak(attendanceId: string, breakId: string) {
    try {
      await attendanceService.deleteBreak(breakId)
      const refreshed = await attendanceService.getById(attendanceId)
      setRecords((current) =>
        current.map((record) =>
          record.id === attendanceId ? refreshed : record,
        ),
      )
      toast.success('Break record deleted')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  if (!studentId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Save the Student Profile first before recording attendance.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading attendance...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">
          Daily Attendance
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Attendance and Break Records
        </h1>
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              Mobile Time In / Time Out
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              The system records the current server date and time.
            </p>
          </div>
          <p className="text-sm font-medium text-slate-500">
            {currentTime
              ? currentTime.toLocaleString()
              : 'Loading current time...'}
          </p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            className="rounded-xl bg-blue-600 px-5 py-4 text-base font-semibold text-white hover:bg-blue-700"
            onClick={() => void onQuickAction('TIME_IN')}
          >
            Time In Now
          </button>
          <button
            type="button"
            className="rounded-xl bg-slate-900 px-5 py-4 text-base font-semibold text-white hover:bg-slate-800"
            onClick={() => void onQuickAction('TIME_OUT')}
          >
            Time Out Now
          </button>
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">
          After Time Out, use Add Break to enter break start and break end
          times for the same day.
        </p>
      </section>

      <OcrImportSection
        studentId={studentId}
        onImported={() => setShowAll(true)}
      />

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">
          Manual Previous Attendance
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Enter an earlier attendance date. The system will calculate the
          rendered hours and prevent duplicate dates.
        </p>
        <form
          className="mt-5 grid gap-4 md:grid-cols-2"
          onSubmit={manualForm.handleSubmit(onManualCreate)}
        >
          <div>
            <label htmlFor="manualWorkDate" className="text-sm font-medium">
              Attendance date
            </label>
            <input
              id="manualWorkDate"
              type="date"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('workDate')}
            />
          </div>
          <div>
            <label htmlFor="manualRemarks" className="text-sm font-medium">
              Remarks
            </label>
            <input
              id="manualRemarks"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('remarks')}
            />
          </div>
          <div>
            <label htmlFor="manualTimeIn" className="text-sm font-medium">
              Time in
            </label>
            <input
              id="manualTimeIn"
              type="time"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('timeIn')}
            />
          </div>
          <div>
            <label htmlFor="manualTimeOut" className="text-sm font-medium">
              Time out
            </label>
            <input
              id="manualTimeOut"
              type="time"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('timeOut')}
            />
          </div>
          <div>
            <label htmlFor="manualBreakStart" className="text-sm font-medium">
              Break start
            </label>
            <input
              id="manualBreakStart"
              type="time"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('breakStart')}
            />
          </div>
          <div>
            <label htmlFor="manualBreakEnd" className="text-sm font-medium">
              Break end
            </label>
            <input
              id="manualBreakEnd"
              type="time"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('breakEnd')}
            />
          </div>
          <div className="md:col-span-2 rounded-lg bg-slate-50 p-4">
            <p className="text-sm text-slate-600">Calculated rendered time</p>
            <p className="mt-1 text-xl font-bold text-blue-600">
              {manualRenderedMinutes} minutes
            </p>
          </div>
          <div className="md:col-span-2">
            {manualForm.formState.errors.root && (
              <p className="mb-3 text-sm text-red-600">
                {manualForm.formState.errors.root.message}
              </p>
            )}
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Save previous attendance
            </button>
          </div>
        </form>
      </section>

      <form
        className="mt-8 grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
        onSubmit={attendanceForm.handleSubmit(onCreate)}
      >
        <div>
          <label htmlFor="workDate" className="text-sm font-medium">
            Work date
          </label>
          <input
            id="workDate"
            type="date"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...attendanceForm.register('workDate')}
          />
        </div>
        <div>
          <label htmlFor="status" className="text-sm font-medium">
            Status
          </label>
          <select
            id="status"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...attendanceForm.register('status')}
          >
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="INCOMPLETE">Incomplete</option>
            <option value="HOLIDAY">Holiday</option>
            <option value="REST_DAY">Rest day</option>
          </select>
        </div>
        <div>
          <label htmlFor="timeIn" className="text-sm font-medium">
            Time-in
          </label>
          <input
            id="timeIn"
            type="time"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...attendanceForm.register('timeIn')}
          />
        </div>
        <div>
          <label htmlFor="timeOut" className="text-sm font-medium">
            Time-out
          </label>
          <input
            id="timeOut"
            type="time"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...attendanceForm.register('timeOut')}
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="remarks" className="text-sm font-medium">
            Remarks
          </label>
          <input
            id="remarks"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...attendanceForm.register('remarks')}
          />
        </div>
        <div className="md:col-span-2">
          {attendanceForm.formState.errors.root && (
            <p className="mb-3 text-sm text-red-600">
              {attendanceForm.formState.errors.root.message}
            </p>
          )}
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Save attendance
          </button>
        </div>
      </form>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-950">
            {showAll ? 'All attendance records' : 'Current month records'}
          </h2>
          <button
            type="button"
            className="text-sm font-medium text-blue-600"
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? 'Show current month' : 'Show all records'}
          </button>
        </div>
        <div className="mt-4 space-y-4">
          {records.length === 0 && (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              No attendance records for this month.
            </p>
          )}
          {records.map((record) => (
            <article
              key={record.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-950">
                    {record.workDate.slice(0, 10)}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {record.status} · {formatTime(record.timeIn)}–
                    {formatTime(record.timeOut)} ·{' '}
                    {record.renderedMinutes} minutes
                  </p>
                  <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {sourceLabel(record.source)}
                  </span>
                </div>
                <button
                  type="button"
                  className="text-sm font-medium text-red-600"
                  onClick={() => void onDelete(record.id)}
                >
                  Delete
                </button>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-700">
                    Break records
                  </p>
                  <button
                    type="button"
                    className="text-sm font-medium text-blue-600"
                    onClick={() =>
                      setAddingBreakId(
                        addingBreakId === record.id ? null : record.id,
                      )
                    }
                  >
                    Add break
                  </button>
                </div>
                {record.breaks.map((breakRecord) => (
                  <div
                    key={breakRecord.id}
                    className="mt-3 flex items-center justify-between text-sm text-slate-600"
                  >
                    <span>
                      {formatTime(breakRecord.breakStart)}–
                      {formatTime(breakRecord.breakEnd)} ·{' '}
                      {breakRecord.durationMinutes} minutes
                    </span>
                    <button
                      type="button"
                      className="text-red-600"
                      onClick={() =>
                        void onDeleteBreak(record.id, breakRecord.id)
                      }
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {addingBreakId === record.id && (
                  <form
                    className="mt-4 grid gap-3 sm:grid-cols-3"
                    onSubmit={breakForm.handleSubmit((values) =>
                      onAddBreak(record.id, values),
                    )}
                  >
                    <input
                      type="time"
                      aria-label="Break start"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      {...breakForm.register('breakStart')}
                    />
                    <input
                      type="time"
                      aria-label="Break end"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      {...breakForm.register('breakEnd')}
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Save break
                    </button>
                  </form>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
