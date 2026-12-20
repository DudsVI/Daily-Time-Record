export type SystemSettings = {
  id: string
  requiredOjtHours: number
  certificationText: string
  paperSize: 'A4' | 'LETTER' | 'LEGAL'
  weeklyStartDay: number
  createdAt: string
  updatedAt: string
}
