import { api } from './api'
import type { Company } from '../types/company'

export type CompanyInput = {
  companyName: string
  department: string
  supervisorName: string
}

export const companyService = {
  async getByStudentId(studentId: string): Promise<Company> {
    const response = await api.get<Company>(`/companies/${studentId}`)
    return response.data
  },

  async create(
    studentId: string,
    input: CompanyInput,
  ): Promise<Company> {
    const response = await api.post<Company>('/companies', {
      studentId,
      ...input,
    })
    return response.data
  },

  async update(
    studentId: string,
    input: CompanyInput,
  ): Promise<Company> {
    const response = await api.patch<Company>(
      `/companies/${studentId}`,
      input,
    )
    return response.data
  },
}
