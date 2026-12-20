import { api } from './api'
import type { Student } from '../types/student'

export type StudentInput = {
  fullName: string
  studentNumber: string
  courseSection: string
  schoolName: string
  requiredOjtHours: number
}

export const studentService = {
  async getById(id: string): Promise<Student> {
    const response = await api.get<Student>(`/students/${id}`)
    return response.data
  },

  async create(input: StudentInput): Promise<Student> {
    const response = await api.post<Student>('/students', input)
    return response.data
  },

  async update(id: string, input: StudentInput): Promise<Student> {
    const response = await api.patch<Student>(`/students/${id}`, input)
    return response.data
  },
}
