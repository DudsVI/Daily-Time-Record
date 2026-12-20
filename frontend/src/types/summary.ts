export type WeeklySummary = {
  weekStart: string
  weekEnd: string
  weeklyStartDay: number
  totalRenderedMinutes: number
  totalRenderedHours: number
}

export type MonthlySummary = {
  month: number
  year: number
  reportingPeriodStart: string
  reportingPeriodEnd: string
  totalRenderedMinutes: number
  totalRenderedHours: number
}

export type OverallSummary = {
  requiredOjtHours: number
  requiredOjtMinutes: number
  totalRenderedMinutes: number
  totalRenderedHours: number
  remainingRequiredMinutes: number
  remainingRequiredHours: number
}
