export type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'INCOMPLETE'
  | 'HOLIDAY'
  | 'REST_DAY'

export type AttendanceSource = 'ONLINE' | 'MANUAL' | 'OCR_IMPORT'

export type BreakRecord = {
  id: string
  attendanceId: string
  breakStart: string
  breakEnd: string | null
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
  source: AttendanceSource
  breaks: BreakRecord[]
}
