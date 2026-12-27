// Calendar keys are local dates. Using UTC for "today" moves late-night entries to the next day.
export const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export const localDate = (key: string) => new Date(key + 'T12:00:00')
export const addDays = (key: string, n: number) => {
  const d = localDate(key)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
export const distance = (a: string, b: string) =>
  Math.round((localDate(b).getTime() - localDate(a).getTime()) / 86400000)
export const weekStart = (key: string) => addDays(key, -((localDate(key).getDay() + 6) % 7))
export const days = (start: string, length = 7) => Array.from({ length }, (_, i) => addDays(start, i))
export const monthStart = (day: string, n = 0) => {
  const d = localDate(day)
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  return dayKey(d)
}
export const fmt = (key: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) =>
  localDate(key).toLocaleDateString('en-US', options)
export const longDate = (key: string) => fmt(key, { weekday: 'long', month: 'long', day: 'numeric' })
export const monthName = (day: string) => fmt(day, { month: 'long', year: 'numeric' })
export const timeText = (time: string, clock24 = false) => {
  if (!time) return 'Anytime'
  if (clock24) return time
  const [h, m] = time.split(':').map(Number)
  return (h % 12 || 12) + ':' + pad(m) + (h >= 12 ? ' PM' : ' AM')
}
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
export const fromMinutes = (minutes: number) => pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
export const currentMinutes = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}
export const greeting = (h = new Date().getHours()) =>
  h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
export const relativeDate = (key: string, today: string) =>
  key === today
    ? 'Today'
    : key === addDays(today, 1)
      ? 'Tomorrow'
      : key === addDays(today, -1)
        ? 'Yesterday'
        : fmt(
            key,
            key.slice(0, 4) === today.slice(0, 4)
              ? undefined
              : { month: 'short', day: 'numeric', year: 'numeric' },
          )
export type Repeat = 'once' | 'daily' | 'weekdays' | 'weekly' | 'monthly'
// Generate independent calendar dates, keeping the anchor day when a shorter
// month needs to be clamped (Jan 31 -> Feb 28 -> Mar 31).
export function occurrences(start: string, repeat: Repeat, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 52)
    throw RangeError('Repeat count must be between 1 and 52')
  if (repeat === 'once') return [start]
  const result = [start]
  for (let n = 1; n < count; n++) {
    if (repeat === 'monthly') {
      const key = monthStart(start, n)
      const last = localDate(addDays(monthStart(key, 1), -1)).getDate()
      result.push(addDays(key, Math.min(localDate(start).getDate(), last) - 1))
    } else {
      let next = addDays(result[n - 1], repeat === 'weekly' ? 7 : 1)
      if (repeat === 'weekdays') while ([0, 6].includes(localDate(next).getDay())) next = addDays(next, 1)
      result.push(next)
    }
  }
  return result
}
