import { api } from './api'
import type { SystemSettings } from '../types/settings'

export type SettingsInput = {
  requiredOjtHours: number
  certificationText: string
  paperSize: 'A4' | 'LETTER' | 'LEGAL'
  weeklyStartDay: number
}

export const settingsService = {
  async get(): Promise<SystemSettings> {
    const response = await api.get<SystemSettings>('/settings')
    return response.data
  },

  async upsert(input: SettingsInput): Promise<SystemSettings> {
    const response = await api.put<SystemSettings>('/settings', input)
    return response.data
  },
}
