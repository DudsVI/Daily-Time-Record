import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  companyService,
  type CompanyInput,
} from '../services/company.service'
import { useAppStore } from '../store/useAppStore'

const companySchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(1, 'Company name is required')
    .max(200),
  department: z
    .string()
    .trim()
    .min(1, 'Department is required')
    .max(200),
  supervisorName: z
    .string()
    .trim()
    .min(1, 'Supervisor name is required')
    .max(200),
})

type CompanyFormValues = z.infer<typeof companySchema>

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to save company information'
  }

  return 'Unable to save company information'
}

export function CompanyPage() {
  const studentId = useAppStore((state) => state.studentId)
  const [loadedStudentId, setLoadedStudentId] = useState<string | null>(
    null,
  )
  const [saving, setSaving] = useState(false)
  const [companyExists, setCompanyExists] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
  })

  useEffect(() => {
    if (!studentId) {
      return
    }

    let active = true

    companyService
      .getByStudentId(studentId)
      .then((company) => {
        if (active) {
          reset(company)
          setCompanyExists(true)
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        if (axios.isAxiosError(error) && error.response?.status === 404) {
          setCompanyExists(false)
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
  }, [reset, studentId])

  const loading = studentId !== null && loadedStudentId !== studentId

  async function onSubmit(values: CompanyFormValues) {
    if (!studentId) {
      return
    }

    setSaving(true)

    try {
      const input: CompanyInput = values
      const company = companyExists
        ? await companyService.update(studentId, input)
        : await companyService.create(studentId, input)

      reset(company)
      setCompanyExists(true)
      toast.success('Company information saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (!studentId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Save the Student Profile first before adding company information.
      </div>
    )
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading company information...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">
          Company Information
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          OJT Company and Supervisor
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Enter the company details that will appear in your DTR reports.
        </p>
      </div>

      <form
        className="mt-8 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        onSubmit={handleSubmit(onSubmit)}
      >
        <div>
          <label
            htmlFor="companyName"
            className="text-sm font-medium text-slate-700"
          >
            Company name
          </label>
          <input
            id="companyName"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            {...register('companyName')}
          />
          {errors.companyName && (
            <p className="mt-1 text-sm text-red-600">
              {errors.companyName.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="department"
            className="text-sm font-medium text-slate-700"
          >
            Department
          </label>
          <input
            id="department"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            {...register('department')}
          />
          {errors.department && (
            <p className="mt-1 text-sm text-red-600">
              {errors.department.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="supervisorName"
            className="text-sm font-medium text-slate-700"
          >
            Immediate supervisor
          </label>
          <input
            id="supervisorName"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            {...register('supervisorName')}
          />
          {errors.supervisorName && (
            <p className="mt-1 text-sm text-red-600">
              {errors.supervisorName.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save company information'}
        </button>
      </form>
    </div>
  )
}
