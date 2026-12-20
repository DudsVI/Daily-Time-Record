export type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'INCOMPLETE'
  | 'HOLIDAY'
  | 'REST_DAY'

export type BreakRecord = {
  id: string
  attendanceId: string
  breakStart: string
  breakEnd: string
  durationMinutes: number
}

export type Attendance = {
  id: string
  studentId: string
  workDate: string
  timeIn: string | null
  timeOut: string | null
  status: AttendanceStatus
  renderedMinutes: number
  remarks: string | null
  breaks: BreakRecord[]
}
