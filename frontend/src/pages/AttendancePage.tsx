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
  type QuickAction,
} from '../services/attendance.service'
import { useAppStore } from '../store/useAppStore'
import type { Attendance, AttendanceSource } from '../types/attendance'

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format')

const optionalTimeSchema = z
  .union([timeSchema, z.literal('')])
  .transform((value) => (value === '' ? undefined : value))
  .optional()

const attendanceSchema = z
  .object({
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date'),
    timeIn: optionalTimeSchema,
    timeOut: optionalTimeSchema,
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
        path: ['timeOut'],
        message: 'PRESENT records require time-in and time-out',
      })
    }

    if (value.timeIn && value.timeOut && value.timeOut <= value.timeIn) {
      context.addIssue({
        code: 'custom',
        path: ['timeOut'],
        message: 'Time-out must be later than time-in',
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
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date'),
    timeIn: timeSchema,
    timeOut: timeSchema,
    breakStart: optionalTimeSchema,
    breakEnd: optionalTimeSchema,
    remarks: z.string().trim().max(500).optional(),
  })
  .superRefine((value, context) => {
    if (value.timeOut <= value.timeIn) {
      context.addIssue({
        code: 'custom',
        path: ['timeOut'],
        message: 'Time-out must be later than time-in',
      })
    }

    if (
      (value.breakStart && !value.breakEnd) ||
      (!value.breakStart && value.breakEnd)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['breakEnd'],
        message: 'Enter both break start and break end',
      })
    }

    if (value.breakStart && value.breakEnd) {
      if (value.breakEnd <= value.breakStart) {
        context.addIssue({
          code: 'custom',
          path: ['breakEnd'],
          message: 'Break end must be later than break start',
        })
      }

      if (
        value.breakStart < value.timeIn ||
        value.breakEnd > value.timeOut
      ) {
        context.addIssue({
          code: 'custom',
          path: ['breakEnd'],
          message: 'Break must fit within attendance time',
        })
      }
    }
  })

type AttendanceFormValues = z.infer<typeof attendanceSchema>
type BreakFormValues = z.infer<typeof breakSchema>
type ManualAttendanceFormValues = z.input<
  typeof manualAttendanceSchema
>
type AttendanceFormInput = z.input<typeof attendanceSchema>

function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const today = getLocalDateString()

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

function formatHoursAndMinutes(totalMinutes: number): string {
  const hours = (totalMinutes / 60).toFixed(2)
  return `${hours} hrs (${totalMinutes} min)`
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

function sourceLabel(source: AttendanceSource): string {
  switch (source) {
    case 'MANUAL':
      return 'Manual Entry'
    case 'OCR_IMPORT':
      return 'OCR Import'
    default:
      return 'Online Attendance'
  }
}

function sourceBadgeClass(source: AttendanceSource): string {
  switch (source) {
    case 'MANUAL':
      return 'bg-amber-50 text-amber-800 border border-amber-200'
    case 'OCR_IMPORT':
      return 'bg-purple-50 text-purple-800 border border-purple-200'
    default:
      return 'bg-blue-50 text-blue-800 border border-blue-200'
  }
}

export function AttendancePage() {
  const studentId = useAppStore((state) => state.studentId)
  const [records, setRecords] = useState<Attendance[]>([])
  const [loadedStudentId, setLoadedStudentId] = useState<string | null>(
    null,
  )
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date())
  const [quickActionBusy, setQuickActionBusy] = useState<QuickAction | null>(
    null,
  )
  const [addingBreakId, setAddingBreakId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(true)
  const [sourceFilter, setSourceFilter] = useState<'ALL' | AttendanceSource>('ALL')
  const [recordsVersion, setRecordsVersion] = useState(0)
  const attendanceForm = useForm<AttendanceFormInput, unknown, AttendanceFormValues>({
    resolver: zodResolver(attendanceSchema),
    defaultValues: {
      workDate: today,
      status: 'PRESENT',
    },
  })
  const breakForm = useForm<BreakFormValues>({
    resolver: zodResolver(breakSchema),
  })
  const editForm = useForm<AttendanceFormInput, unknown, AttendanceFormValues>({
    resolver: zodResolver(attendanceSchema),
  })
  const manualForm = useForm<ManualAttendanceFormValues, unknown, z.output<typeof manualAttendanceSchema>>({
    resolver: zodResolver(manualAttendanceSchema),
    defaultValues: {
      workDate: today,
      timeIn: '',
      timeOut: '',
      breakStart: '',
      breakEnd: '',
      remarks: '',
    },
  })
  const manualValues = useWatch({
    control: manualForm.control,
  })
  const manualRenderedMinutes =
    calculateManualRenderedMinutes(manualValues)
  const manualDuplicateDate = Boolean(
    manualValues.workDate &&
      records.some(
        (record) => record.workDate.slice(0, 10) === manualValues.workDate,
      ),
  )

  useEffect(() => {
    const interval = window.setInterval(() => setCurrentTime(new Date()), 1000)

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
  }, [showAll, studentId, recordsVersion])

  const loading = studentId !== null && loadedStudentId !== studentId

  const todayDate = getLocalDateString(currentTime)
  const todayRecord =
    records.find((record) => record.workDate.slice(0, 10) === todayDate) ?? null
  const activeBreak =
    todayRecord?.breaks.find((record) => record.breakEnd === null) ?? null
  const hasTimedIn = Boolean(todayRecord?.timeIn)
  const hasTimedOut = Boolean(todayRecord?.timeOut)
  const completedBreakMinutes =
    todayRecord?.breaks.reduce(
      (total, record) => total + record.durationMinutes,
      0,
    ) ?? 0

  async function onQuickAction(action: QuickAction) {
    if (quickActionBusy) {
      return
    }

    setQuickActionBusy(action)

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
      setRecordsVersion((version) => version + 1)

      const labels: Record<QuickAction, { done: string; already: string }> = {
        TIME_IN: {
          done: 'Time-in recorded',
          already: 'Time-in was already recorded',
        },
        BREAK_START: {
          done: 'Break started',
          already: 'Break is already in progress',
        },
        BREAK_END: {
          done: 'Break ended',
          already: 'Break was already ended',
        },
        TIME_OUT: {
          done: 'Time-out recorded',
          already: 'Time-out was already recorded',
        },
      }

      if (result.changed) {
        toast.success(labels[action].done)
      } else {
        toast.info(labels[action].already)
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setQuickActionBusy(null)
    }
  }

  async function onManualCreate(values: z.output<typeof manualAttendanceSchema>) {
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
      setRecordsVersion((version) => version + 1)
      setShowAll(true)
      manualForm.reset({
        workDate: values.workDate,
        timeIn: '',
        timeOut: '',
        breakStart: '',
        breakEnd: '',
        remarks: '',
      })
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
        [...current.filter((record) => record.id !== created.id), created].sort(
          (a, b) => a.workDate.localeCompare(b.workDate),
        ),
      )
      setRecordsVersion((version) => version + 1)
      attendanceForm.reset({
        workDate: values.workDate,
        status: 'PRESENT',
        timeIn: '',
        timeOut: '',
        remarks: '',
      })
      toast.success('Attendance record saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  function startEditing(record: Attendance) {
    setEditingId(record.id)
    editForm.reset({
      workDate: record.workDate.slice(0, 10),
      status: record.status,
      timeIn: record.timeIn ? formatTime(record.timeIn) : '',
      timeOut: record.timeOut ? formatTime(record.timeOut) : '',
      remarks: record.remarks ?? '',
    })
  }

  async function onSaveEdit(id: string, values: AttendanceFormValues) {
    try {
      const updated = await attendanceService.update(id, {
        workDate: values.workDate,
        status: values.status,
        timeIn: values.timeIn ?? null,
        timeOut: values.timeOut ?? null,
        remarks: values.remarks || null,
      })
      setRecords((current) =>
        current
          .map((record) => (record.id === id ? updated : record))
          .sort((a, b) => a.workDate.localeCompare(b.workDate)),
      )
      setRecordsVersion((version) => version + 1)
      setEditingId(null)
      toast.success('Attendance record updated')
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
      setRecordsVersion((version) => version + 1)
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

  const filteredRecords =
    sourceFilter === 'ALL'
      ? records
      : records.filter((record) => record.source === sourceFilter)
  const totalFilteredMinutes = filteredRecords.reduce(
    (total, record) =>
      record.status === 'PRESENT' ? total + record.renderedMinutes : total,
    0,
  )
  const sourceCounts = {
    ALL: records.length,
    ONLINE: records.filter((record) => record.source === 'ONLINE').length,
    OCR_IMPORT: records.filter((record) => record.source === 'OCR_IMPORT')
      .length,
    MANUAL: records.filter((record) => record.source === 'MANUAL').length,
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
            {currentTime.toLocaleString()}
          </p>
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm">
          {!hasTimedIn && (
            <p className="font-medium text-slate-700">
              Today ({todayDate}): Not timed in yet.
            </p>
          )}
          {hasTimedIn && !hasTimedOut && !activeBreak && (
            <p className="font-medium text-blue-700">
              Working · Timed in at {formatTime(todayRecord?.timeIn ?? null)}
              {completedBreakMinutes > 0
                ? ` · Total break: ${completedBreakMinutes} min`
                : ''}
            </p>
          )}
          {hasTimedIn && !hasTimedOut && activeBreak && (
            <p className="font-medium text-amber-700">
              On break since {formatTime(activeBreak.breakStart)} · Timed in at{' '}
              {formatTime(todayRecord?.timeIn ?? null)}
            </p>
          )}
          {hasTimedOut && todayRecord && (
            <p className="font-medium text-emerald-700">
              Completed · {formatTime(todayRecord.timeIn)}–
              {formatTime(todayRecord.timeOut)} · Break: {completedBreakMinutes}{' '}
              min · Rendered:{' '}
              {formatHoursAndMinutes(todayRecord.renderedMinutes)}
            </p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={hasTimedIn || quickActionBusy !== null}
            className="min-h-12 rounded-xl bg-blue-600 px-5 py-4 text-base font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void onQuickAction('TIME_IN')}
          >
            {quickActionBusy === 'TIME_IN' ? 'Recording...' : 'Time In Now'}
          </button>
          <button
            type="button"
            disabled={
              !hasTimedIn ||
              hasTimedOut ||
              Boolean(activeBreak) ||
              quickActionBusy !== null
            }
            className="min-h-12 rounded-xl bg-slate-900 px-5 py-4 text-base font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void onQuickAction('TIME_OUT')}
          >
            {quickActionBusy === 'TIME_OUT' ? 'Recording...' : 'Time Out Now'}
          </button>
          <button
            type="button"
            disabled={
              !hasTimedIn ||
              hasTimedOut ||
              Boolean(activeBreak) ||
              quickActionBusy !== null
            }
            className="min-h-12 rounded-xl bg-amber-600 px-5 py-4 text-base font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void onQuickAction('BREAK_START')}
          >
            {quickActionBusy === 'BREAK_START' ? 'Starting...' : 'Break Start'}
          </button>
          <button
            type="button"
            disabled={!activeBreak || hasTimedOut || quickActionBusy !== null}
            className="min-h-12 rounded-xl bg-emerald-600 px-5 py-4 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void onQuickAction('BREAK_END')}
          >
            {quickActionBusy === 'BREAK_END' ? 'Ending...' : 'Break End'}
          </button>
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">
          Tap Break Start and Break End during your shift to deduct break time
          automatically when you Time Out. You can also adjust breaks later with
          Add break.
        </p>
      </section>

      <OcrImportSection
        studentId={studentId}
        recordsVersion={recordsVersion}
        onImported={() => {
          setShowAll(true)
          setRecordsVersion((version) => version + 1)
        }}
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
            {manualForm.formState.errors.workDate && (
              <p className="mt-1 text-xs text-red-600">
                {manualForm.formState.errors.workDate.message}
              </p>
            )}
            {manualDuplicateDate && (
              <p className="mt-1 text-xs text-amber-700">
                An attendance record already exists for this date.
              </p>
            )}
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
            {manualForm.formState.errors.remarks && (
              <p className="mt-1 text-xs text-red-600">
                {manualForm.formState.errors.remarks.message}
              </p>
            )}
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
            {manualForm.formState.errors.timeIn && (
              <p className="mt-1 text-xs text-red-600">
                {manualForm.formState.errors.timeIn.message}
              </p>
            )}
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
            {manualForm.formState.errors.timeOut && (
              <p className="mt-1 text-xs text-red-600">
                {manualForm.formState.errors.timeOut.message}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="manualBreakStart" className="text-sm font-medium">
              Break start (optional)
            </label>
            <input
              id="manualBreakStart"
              type="time"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('breakStart')}
            />
            {manualForm.formState.errors.breakStart && (
              <p className="mt-1 text-xs text-red-600">
                {manualForm.formState.errors.breakStart.message}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="manualBreakEnd" className="text-sm font-medium">
              Break end (optional)
            </label>
            <input
              id="manualBreakEnd"
              type="time"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...manualForm.register('breakEnd')}
            />
            {manualForm.formState.errors.breakEnd && (
              <p className="mt-1 text-xs text-red-600">
                {manualForm.formState.errors.breakEnd.message}
              </p>
            )}
          </div>
          <div className="md:col-span-2 rounded-lg bg-slate-50 p-4">
            <p className="text-sm text-slate-600">Calculated rendered time</p>
            <p className="mt-1 text-xl font-bold text-blue-600">
              {formatHoursAndMinutes(manualRenderedMinutes)}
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

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">
          Record Attendance by Status
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Log an attendance record with a specific status (Present, Absent,
          Incomplete, Holiday, or Rest day).
        </p>
        <form
          className="mt-5 grid gap-4 md:grid-cols-2"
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
            {attendanceForm.formState.errors.workDate && (
              <p className="mt-1 text-xs text-red-600">
                {attendanceForm.formState.errors.workDate.message}
              </p>
            )}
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
            {attendanceForm.formState.errors.timeIn && (
              <p className="mt-1 text-xs text-red-600">
                {attendanceForm.formState.errors.timeIn.message}
              </p>
            )}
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
            {attendanceForm.formState.errors.timeOut && (
              <p className="mt-1 text-xs text-red-600">
                {attendanceForm.formState.errors.timeOut.message}
              </p>
            )}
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
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              {showAll
                ? 'Combined Attendance History'
                : 'Current Month Attendance'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Total shown ({filteredRecords.length}{' '}
              {filteredRecords.length === 1 ? 'record' : 'records'}):{' '}
              <span className="font-semibold text-slate-900">
                {formatHoursAndMinutes(totalFilteredMinutes)}
              </span>
            </p>
          </div>
          <button
            type="button"
            className="text-sm font-medium text-blue-600"
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? 'Show current month only' : 'Show all records'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { value: 'ALL', label: `All (${sourceCounts.ALL})` },
              {
                value: 'ONLINE',
                label: `Online Attendance (${sourceCounts.ONLINE})`,
              },
              {
                value: 'OCR_IMPORT',
                label: `OCR Import (${sourceCounts.OCR_IMPORT})`,
              },
              {
                value: 'MANUAL',
                label: `Manual Entry (${sourceCounts.MANUAL})`,
              },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSourceFilter(option.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                sourceFilter === option.value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-4">
          {filteredRecords.length === 0 && (
            <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              {showAll
                ? 'No attendance records match this filter.'
                : 'No attendance records for this month.'}
            </p>
          )}
          {filteredRecords.map((record) => (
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
                    {formatHoursAndMinutes(record.renderedMinutes)}
                  </p>
                  {record.remarks && (
                    <p className="mt-1 text-xs text-slate-500">
                      Remarks: {record.remarks}
                    </p>
                  )}
                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${sourceBadgeClass(
                      record.source,
                    )}`}
                  >
                    {sourceLabel(record.source)}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    className="text-sm font-medium text-blue-600"
                    onClick={() =>
                      editingId === record.id
                        ? setEditingId(null)
                        : startEditing(record)
                    }
                  >
                    {editingId === record.id ? 'Cancel' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    className="text-sm font-medium text-red-600"
                    onClick={() => void onDelete(record.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {editingId === record.id && (
                <form
                  className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2"
                  onSubmit={editForm.handleSubmit((values) =>
                    onSaveEdit(record.id, values),
                  )}
                >
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Date
                    </label>
                    <input
                      type="date"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      {...editForm.register('workDate')}
                    />
                    {editForm.formState.errors.workDate && (
                      <p className="mt-1 text-xs text-red-600">
                        {editForm.formState.errors.workDate.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Status
                    </label>
                    <select
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      {...editForm.register('status')}
                    >
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                      <option value="INCOMPLETE">Incomplete</option>
                      <option value="HOLIDAY">Holiday</option>
                      <option value="REST_DAY">Rest day</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Time-in
                    </label>
                    <input
                      type="time"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      {...editForm.register('timeIn')}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">
                      Time-out
                    </label>
                    <input
                      type="time"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      {...editForm.register('timeOut')}
                    />
                    {editForm.formState.errors.timeOut && (
                      <p className="mt-1 text-xs text-red-600">
                        {editForm.formState.errors.timeOut.message}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-slate-600">
                      Remarks
                    </label>
                    <input
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      {...editForm.register('remarks')}
                    />
                  </div>
                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Save changes
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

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
                      {breakRecord.breakEnd
                        ? `${formatTime(breakRecord.breakEnd)} · ${breakRecord.durationMinutes} minutes`
                        : 'In progress'}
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
