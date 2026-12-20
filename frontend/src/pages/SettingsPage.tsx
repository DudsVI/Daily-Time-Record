import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  settingsService,
  type SettingsInput,
} from '../services/settings.service'

const certificationText =
  'I hereby certify that the information stated above is true and correct and that the rendered hours reflect my actual attendance during my On-the-Job Training.'

const settingsSchema = z.object({
  requiredOjtHours: z.number().int().positive(),
  certificationText: z.string().trim().min(1),
  paperSize: z.enum(['A4', 'LETTER', 'LEGAL']),
  weeklyStartDay: z.number().int().min(0).max(6),
})

type SettingsFormValues = z.infer<typeof settingsSchema>

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ error?: string }>(error)) {
    return error.response?.data?.error ?? 'Unable to save settings'
  }

  return 'Unable to save settings'
}

export function SettingsPage() {
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      requiredOjtHours: 486,
      certificationText,
      paperSize: 'A4',
      weeklyStartDay: 1,
    },
  })

  useEffect(() => {
    let active = true

    settingsService
      .get()
      .then((settings) => {
        if (active) {
          reset(settings)
        }
      })
      .catch((error: unknown) => {
        if (
          active &&
          !(axios.isAxiosError(error) && error.response?.status === 404)
        ) {
          toast.error(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (active) {
          setLoaded(true)
        }
      })

    return () => {
      active = false
    }
  }, [reset])

  async function onSubmit(values: SettingsFormValues) {
    setSaving(true)

    try {
      const input: SettingsInput = values
      const settings = await settingsService.upsert(input)
      reset(settings)
      toast.success('Settings saved')
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (!loaded) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading settings...
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div>
        <p className="text-sm font-semibold text-blue-600">Settings</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          OJT and Report Preferences
        </h1>
      </div>

      <form
        className="mt-8 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        onSubmit={handleSubmit(onSubmit)}
      >
        <div>
          <label
            htmlFor="requiredOjtHours"
            className="text-sm font-medium"
          >
            Required OJT hours
          </label>
          <input
            id="requiredOjtHours"
            type="number"
            min="1"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...register('requiredOjtHours', { valueAsNumber: true })}
          />
          {errors.requiredOjtHours && (
            <p className="mt-1 text-sm text-red-600">
              {errors.requiredOjtHours.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="certificationText"
            className="text-sm font-medium"
          >
            Certification statement
          </label>
          <textarea
            id="certificationText"
            rows={4}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            {...register('certificationText')}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="paperSize" className="text-sm font-medium">
              Paper size
            </label>
            <select
              id="paperSize"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...register('paperSize')}
            >
              <option value="A4">A4</option>
              <option value="LETTER">Letter</option>
              <option value="LEGAL">Legal</option>
            </select>
          </div>
          <div>
            <label htmlFor="weeklyStartDay" className="text-sm font-medium">
              Week starts on
            </label>
            <select
              id="weeklyStartDay"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
              {...register('weeklyStartDay', { valueAsNumber: true })}
            >
              <option value="0">Sunday</option>
              <option value="1">Monday</option>
              <option value="2">Tuesday</option>
              <option value="3">Wednesday</option>
              <option value="4">Thursday</option>
              <option value="5">Friday</option>
              <option value="6">Saturday</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save settings'}
        </button>
      </form>
    </div>
  )
}
