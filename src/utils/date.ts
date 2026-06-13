import {
  addDays,
  format,
  isAfter,
  isBefore,
  isSameDay,
  parseISO,
  startOfDay,
} from 'date-fns'

export const toDateKey = (date: Date) => format(date, 'yyyy-MM-dd')

export const todayKey = () => toDateKey(new Date())

export const tomorrowKey = () => toDateKey(addDays(new Date(), 1))

export const nextSevenDayKey = () => toDateKey(addDays(new Date(), 7))

export const formatDueLabel = (dateKey?: string) => {
  if (!dateKey) return '无日期'
  const date = parseISO(dateKey)
  if (isSameDay(date, new Date())) return '今天'
  if (isSameDay(date, addDays(new Date(), 1))) return '明天'
  return format(date, 'M月d日')
}

export const isWithinNextSevenDays = (dateKey?: string) => {
  if (!dateKey) return false
  const date = startOfDay(parseISO(dateKey))
  const today = startOfDay(new Date())
  const next = startOfDay(addDays(new Date(), 7))
  return (
    (isAfter(date, today) || isSameDay(date, today)) &&
    (isBefore(date, next) || isSameDay(date, next))
  )
}
