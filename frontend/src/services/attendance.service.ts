import { api } from './api'
import type {
  Attendance,
  AttendanceStatus,
  BreakRecord,
} from '../types/attendance'

export type AttendanceInput = {
  workDate: string
  timeIn?: string
  timeOut?: string
  status: AttendanceStatus
  remarks?: string
}

export type BreakInput = {
  breakStart: string
  breakEnd: string
}

export const attendanceService = {
  async findMany(
    studentId: string,
    from: string,
    to: string,
  ): Promise<Attendance[]> {
    const response = await api.get<Attendance[]>('/attendance', {
      params: { studentId, from, to },
    })
    return response.data
  },

  async getById(id: string): Promise<Attendance> {
    const response = await api.get<Attendance>(`/attendance/${id}`)
    return response.data
  },

  async create(
    studentId: string,
    input: AttendanceInput,
  ): Promise<Attendance> {
    const response = await api.post<Attendance>('/attendance', {
      studentId,
      ...input,
    })
    return response.data
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/attendance/${id}`)
  },

  async createBreak(
    attendanceId: string,
    input: BreakInput,
  ): Promise<BreakRecord> {
    const response = await api.post<BreakRecord>(
      `/attendance/${attendanceId}/breaks`,
      input,
    )
    return response.data
  },

  async deleteBreak(id: string): Promise<void> {
    await api.delete(`/breaks/${id}`)
  },
}
