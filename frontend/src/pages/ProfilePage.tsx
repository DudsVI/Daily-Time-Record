import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  studentService,
  type StudentInput,
} from '../services/student.service'
import { useAppStore } from '../store/useAppStore'

const studentSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(200),
  studentNumber: z
    .string()
    .trim()
    .min(1, 'Student number is required')
    .max(50),
  courseSection: z
    .string()
    .trim()
    .min(1, 'Course and section is required')
    .max(100),
  schoolName: z
    .string()
    .trim()
    .min(1, 'School name is required')
    .max(200),
  requiredOjtHours: z.number().int().positive('Enter a positive number'),
})

type StudentFormValues = z.infer<typeof studentSchema>

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to save the profile'
  }

  return 'Unable to save the profile'
}

export function ProfilePage() {
  const { studentId, setStudentId, clearStudent } = useAppStore()
  const [loadedStudentId, setLoadedStudentId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
  })

  useEffect(() => {
    if (!studentId) {
      return
    }

    let active = true

    studentService
      .getById(studentId)
      .then((student) => {
        if (active) {
          reset(student)
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        if (axios.isAxiosError(error) && error.response?.status === 404) {
          clearStudent()
        } else {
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
  }, [clearStudent, reset, studentId])

  const loading = studentId !== null && loadedStudentId !== studentId

  async function onSubmit(values: StudentFormValues) {
    setSaving(true)

    try {
      const input: StudentInput = values
      const student = studentId
        ? await studentService.update(studentId, input)
        : await studentService.create(input)

      setStudentId(student.id)
      reset(student)
      toast.success('Student profile saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading student profile...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">Student Profile</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Personal and School Information
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Enter the information that will appear in your DTR reports.
        </p>
      </div>

      <form
        className="mt-8 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        onSubmit={handleSubmit(onSubmit)}
      >
        <div>
          <label
            htmlFor="fullName"
            className="text-sm font-medium text-slate-700"
          >
            Full name
          </label>
          <input
            id="fullName"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            {...register('fullName')}
          />
          {errors.fullName && (
            <p className="mt-1 text-sm text-red-600">
              {errors.fullName.message}
            </p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="studentNumber"
              className="text-sm font-medium text-slate-700"
            >
              Student number
            </label>
            <input
              id="studentNumber"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              {...register('studentNumber')}
            />
            {errors.studentNumber && (
              <p className="mt-1 text-sm text-red-600">
                {errors.studentNumber.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="courseSection"
              className="text-sm font-medium text-slate-700"
            >
              Course and section
            </label>
            <input
              id="courseSection"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              {...register('courseSection')}
            />
            {errors.courseSection && (
              <p className="mt-1 text-sm text-red-600">
                {errors.courseSection.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="schoolName"
            className="text-sm font-medium text-slate-700"
          >
            School name
          </label>
          <input
            id="schoolName"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            {...register('schoolName')}
          />
          {errors.schoolName && (
            <p className="mt-1 text-sm text-red-600">
              {errors.schoolName.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="requiredOjtHours"
            className="text-sm font-medium text-slate-700"
          >
            Required OJT hours
          </label>
          <input
            id="requiredOjtHours"
            type="number"
            min="1"
            step="1"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            {...register('requiredOjtHours', { valueAsNumber: true })}
          />
          {errors.requiredOjtHours && (
            <p className="mt-1 text-sm text-red-600">
              {errors.requiredOjtHours.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </div>
  )
}
