import type { AttendanceSource } from './attendance'

export type ReportAttendance = {
  workDate: string
  timeIn: string | null
  timeOut: string | null
  status: string
  source?: AttendanceSource
  remarks: string | null
  breaks: Array<{
    breakStart: string
    breakEnd: string
    durationMinutes: number
  }>
  breakDurationMinutes: number
  renderedMinutes: number
}

export type ReportSnapshot = {
  student: {
    fullName: string
    studentNumber: string
    courseSection: string
    schoolName: string
    requiredOjtHours: number
  }
  company: {
    companyName: string
    department: string
    supervisorName: string
  }
  month: number
  year: number
  reportingPeriodStart: string
  reportingPeriodEnd: string
  attendance: ReportAttendance[]
  weeklySummaries: Array<{
    weekStart: string
    weekEnd: string
    totalRenderedMinutes: number
    totalRenderedHours: number
  }>
  monthlySummary: {
    totalRenderedMinutes: number
    totalRenderedHours: number
  }
  overallSummary: {
    totalRenderedMinutes: number
    totalRenderedHours: number
    remainingRequiredMinutes: number
    remainingRequiredHours: number
  }
  certificationText: string
  paperSize: string
  generatedAt: string
}

export type DtrReport = {
  id: string
  studentId: string
  month: number
  year: number
  reportingPeriodStart: string
  reportingPeriodEnd: string
  totalRenderedMinutes: number
  reportSnapshot: ReportSnapshot
  generatedAt: string
}
