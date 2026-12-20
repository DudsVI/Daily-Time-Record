import { api } from './api'
import type {
  MonthlySummary,
  OverallSummary,
  WeeklySummary,
} from '../types/summary'

export const summaryService = {
  async getWeekly(
    studentId: string,
    date: string,
  ): Promise<WeeklySummary> {
    const response = await api.get<WeeklySummary>(
      `/students/${studentId}/summaries/weekly`,
      { params: { date } },
    )
    return response.data
  },

  async getMonthly(
    studentId: string,
    month: number,
    year: number,
  ): Promise<MonthlySummary> {
    const response = await api.get<MonthlySummary>(
      `/students/${studentId}/summaries/monthly`,
      { params: { month, year } },
    )
    return response.data
  },

  async getOverall(studentId: string): Promise<OverallSummary> {
    const response = await api.get<OverallSummary>(
      `/students/${studentId}/summaries/overall`,
    )
    return response.data
  },
}
