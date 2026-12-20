export type OcrRow = {
  workDate: string
  timeIn: string
  timeOut: string
  breakStart: string
  breakEnd: string
  remarks: string
  renderedMinutes: number
}

function normalizeDate(value: string): string {
  const iso = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)

  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(
      2,
      '0',
    )}`
  }

  const numeric = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/)

  if (numeric) {
    const first = Number(numeric[1])
    const second = Number(numeric[2])
    const year =
      numeric[3].length === 2
        ? `20${numeric[3]}`
        : numeric[3]
    const month = first > 12 ? second : first
    const day = first > 12 ? first : second

    return `${year}-${String(month).padStart(2, '0')}-${String(
      day,
    ).padStart(2, '0')}`
  }

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return ''
  }

  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function normalizeTime(value: string): string {
  const cleaned = value.trim().toUpperCase().replace(/\s+/g, '')
  const match = cleaned.match(/^(\d{1,2}):(\d{2})(AM|PM)?$/)

  if (!match) {
    return ''
  }

  let hours = Number(match[1])
  const minutes = match[2]
  const meridiem = match[3]

  if (meridiem) {
    if (meridiem === 'AM' && hours === 12) {
      hours = 0
    } else if (meridiem === 'PM' && hours !== 12) {
      hours += 12
    }
  }

  return `${String(hours).padStart(2, '0')}:${minutes}`
}

function minutesFromTime(value: string): number {
  if (!value) {
    return 0
  }

  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function calculateRenderedMinutes(row: OcrRow): number {
  const attendanceMinutes =
    minutesFromTime(row.timeOut) - minutesFromTime(row.timeIn)
  const breakMinutes =
    row.breakStart && row.breakEnd
      ? minutesFromTime(row.breakEnd) - minutesFromTime(row.breakStart)
      : 0

  return Math.max(0, attendanceMinutes - breakMinutes)
}

export function parseOcrRows(text: string): OcrRow[] {
  const datePattern =
    /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})\b/
  const timePattern =
    /\b(?:[01]?\d|2[0-3]):[0-5]\d(?:\s?[APap][Mm])?\b/g

  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const dateMatch = line.match(datePattern)

      if (!dateMatch) {
        return []
      }

      const times = Array.from(line.matchAll(timePattern))
        .map((match) => normalizeTime(match[0]))
        .filter(Boolean)

      if (!times.length) {
        return []
      }

      const workDate = normalizeDate(dateMatch[0])

      if (!workDate) {
        return []
      }

      const cleaned = line
        .replace(datePattern, '')
        .replace(timePattern, '')
        .replace(/\s+/g, ' ')
        .trim()

      const row: OcrRow = {
        workDate,
        timeIn: times[0] ?? '',
        timeOut:
          times.length >= 4 ? (times[3] ?? '') : (times[1] ?? ''),
        breakStart:
          times.length >= 4 ? (times[1] ?? '') : '',
        breakEnd:
          times.length >= 4 ? (times[2] ?? '') : '',
        remarks: cleaned,
        renderedMinutes: 0,
      }

      row.renderedMinutes = calculateRenderedMinutes(row)
      return [row]
    })
}
