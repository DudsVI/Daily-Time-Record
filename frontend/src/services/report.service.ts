import { api } from './api'
import type { DtrReport } from '../types/report'

export const reportService = {
  async generate(
    studentId: string,
    month: number,
    year: number,
  ): Promise<DtrReport> {
    const response = await api.post<DtrReport>('/reports/generate', {
      studentId,
      month,
      year,
    })
    return response.data
  },

  async getHistory(studentId: string): Promise<DtrReport[]> {
    const response = await api.get<DtrReport[]>('/reports', {
      params: { studentId },
    })
    return response.data
  },

  async getById(id: string): Promise<DtrReport> {
    const response = await api.get<DtrReport>(`/reports/${id}`)
    return response.data
  },
}
