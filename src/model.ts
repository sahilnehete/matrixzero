import { z } from 'zod'
import { addDays, dayKey, localDate, days, distance } from './dates'

export const pages = [
  'Today',
  'May',
  'Planner',
  'Habits',
  'Goals',
  'Journal',
  'Life areas',
  'Health',
  'Finances',
  'People',
  'Insights',
  'Settings',
] as const
export type Page = (typeof pages)[number]
export const hues = ['violet', 'blue', 'mint', 'rose', 'amber', 'pink', 'cyan', 'orange'] as const
export const symbols = [
  'briefcase',
  'heart',
  'book',
  'people',
  'leaf',
  'wallet',
  'house',
  'palette',
  'sun',
  'plane',
  'hand',
  'spark',
  'target',
  'dumbbell',
  'water',
  'brain',
  'music',
  'coffee',
  'pen',
  'tree',
  'moon',
  'star',
  'bike',
  'flower',
] as const
const defaults = [
  ['work', 'Work', 'briefcase', 'violet', 'Pick one priority for your next work block'],
  ['health', 'Health', 'heart', 'mint', 'Take a walk or plan a nourishing meal'],
  ['people', 'Relationships', 'people', 'rose', 'Make time for someone you care about'],
  ['learning', 'Learning', 'book', 'blue', 'Read a chapter or practice a new skill'],
  ['mind', 'Mindfulness', 'leaf', 'cyan', 'Sit quietly for five minutes'],
  ['money', 'Finances', 'wallet', 'amber', 'Review spending and set aside savings'],
  ['home', 'Home', 'house', 'orange', 'Reset one small space at home'],
  ['creative', 'Creativity', 'palette', 'pink', 'Make something just for yourself'],
  ['play', 'Leisure', 'sun', 'amber', 'Protect some unstructured time'],
  ['travel', 'Travel', 'plane', 'blue', 'Plan a day trip or your next adventure'],
  ['community', 'Community', 'hand', 'mint', 'Support a neighbor or volunteer'],
  ['meaning', 'Purpose', 'spark', 'violet', 'Reflect on your values or spiritual practice'],
] as const
export const baseAreas = defaults.map(([id, title, icon, color, note]) => ({ id, title, icon, color, note }))
export const currencies = [
  'USD',
  'INR',
  'EUR',
  'GBP',
  'AUD',
  'CAD',
  'JPY',
  'CNY',
  'SGD',
  'BRL',
  'CHF',
  'AED',
  'NZD',
  'ZAR',
  'KRW',
  'MXN',
  'PHP',
  'IDR',
  'PKR',
  'NPR',
  'BDT',
  'TRY',
  'THB',
  'SEK',
  'PLN',
  'NGN',
  'KES',
  'HKD',
  'SAR',
  'MYR',
] as const
export const categories = [
  'Food',
  'Housing',
  'Travel',
  'Health',
  'Shopping',
  'Learning',
  'Entertainment',
  'Bills',
  'Giving',
  'Salary',
  'Freelance',
  'Savings',
  'Other',
] as const
export const moods = ['Rough', 'Low', 'Okay', 'Good', 'Great'] as const
export const uid = () => crypto.randomUUID()
const id = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,64}$/)
  .refine((s) => !(s in Object.prototype))
const title = z.string().trim().min(1).max(180)
const day = z.iso.date().refine((d) => d >= '1900-01-01' && d <= '2199-12-31')
const note = z.string().max(20000)
const base = { id, title, note }
const styled = { color: z.enum(hues), icon: z.enum(symbols) }
const areaSchema = z.object({ ...base, ...styled })
const taskSchema = z.object({
  ...base,
  area: id,
  date: day,
  time: z.union([z.literal(''), z.iso.time({ precision: -1 })]),
  duration: z.number().int().min(1).max(1440),
  priority: z.boolean(),
  done: z.boolean(),
  goal: z.union([id, z.literal('')]),
  kind: z.enum(['task', 'event']),
})
const habitSchema = z.object({
  ...base,
  ...styled,
  area: id,
  start: day,
  weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  checks: z.array(day).max(110000),
})
const goalSchema = z.object({
  ...base,
  area: id,
  date: z.union([day, z.literal('')]),
  target: z.number().int().min(1).max(99999999),
  progress: z.number().int().min(0).max(99999999),
  unit: z.string().max(35),
})
const entrySchema = z.object({ ...base, area: id, date: day })
const transactionSchema = z.object({
  ...base,
  date: day,
  amount: z.number().positive().max(1e12),
  category: z.enum(categories),
  income: z.boolean(),
})
const personSchema = z.object({
  ...base,
  relation: z.string().max(80),
  date: day,
  interval: z.number().int().min(1).max(3650),
})
const checkSchema = z.object({
  mood: z.number().int().min(0).max(5),
  sleep: z.number().min(0).max(24),
  water: z.number().int().min(0).max(100),
  move: z.number().int().min(0).max(1440),
  note,
})
const budget = z.number().nonnegative().max(1e12)
export const settingsSchema = z.object({
  name: z.string().trim().max(36),
  theme: z.enum(['Light', 'Dark', 'System']),
  currency: z.enum(currencies),
  budget,
  clock24: z.boolean(),
  reminders: z.boolean(),
  model: z
    .string()
    .max(100)
    .regex(/^[a-zA-Z0-9_:./-]*$/),
})
const list = <T extends z.ZodType>(schema: T) => z.array(schema).max(100000)
export const workspaceSchema = z
  .object({
    version: z.literal(1),
    settings: settingsSchema,
    areas: list(areaSchema).min(1),
    tasks: list(taskSchema),
    habits: list(habitSchema),
    goals: list(goalSchema),
    entries: list(entrySchema),
    transactions: list(transactionSchema),
    people: list(personSchema),
    health: z.record(day, checkSchema),
    focus: z.record(day, z.number().int().nonnegative().max(1000000)),
  })
  .superRefine((s, ctx) => {
    const ids = new Set<string>()
    const invalid = () => ctx.addIssue({ code: 'custom', message: 'Missing or duplicate record' })
    for (const list of [s.areas, s.tasks, s.habits, s.goals, s.entries, s.transactions, s.people]) {
      for (const r of list) {
        if (ids.has(r.id)) invalid()
        ids.add(r.id)
      }
    }
    const areaIDs = new Set(s.areas.map((a) => a.id)),
      goalIDs = new Set(s.goals.map((a) => a.id))
    if (baseAreas.some((a) => !areaIDs.has(a.id))) invalid()
    for (const r of [...s.tasks, ...s.entries, ...s.habits, ...s.goals]) if (!areaIDs.has(r.area)) invalid()
    for (const r of s.tasks) if (r.goal && !goalIDs.has(r.goal)) invalid()
  })
export type Data = z.infer<typeof workspaceSchema>
export type Settings = Data['settings']
export type Area = Data['areas'][number]
export type Task = Data['tasks'][number]
export type Habit = Data['habits'][number]
export type Goal = Data['goals'][number]
export type Check = z.infer<typeof checkSchema>
export type Collection = 'tasks' | 'habits' | 'goals' | 'entries' | 'people' | 'transactions' | 'areas'
export type Item = Data[Collection][number]
export const labels: Record<Collection, string> = {
  tasks: 'Task',
  habits: 'Habit',
  goals: 'Goal',
  entries: 'Journal entry',
  people: 'Person',
  transactions: 'Transaction',
  areas: 'Life area',
}
export const allWeek = [1, 2, 3, 4, 5, 6, 0]
export const blankCheck = (): Check => ({ mood: 0, water: 0, sleep: 0, move: 0, note: '' })
export const newItems = (date: string, area = 'work') => ({
  tasks: {
    id: uid(),
    title: '',
    note: '',
    area,
    date,
    time: '',
    duration: 30,
    priority: false,
    done: false,
    kind: 'task',
    goal: '',
  } as Task,
  habits: {
    id: uid(),
    title: '',
    note: '',
    area: area === 'work' ? 'health' : area,
    start: date,
    weekdays: allWeek,
    checks: [],
    icon: 'leaf',
    color: 'mint',
  } as Habit,
  goals: { id: uid(), title: '', note: '', area, date: '', target: 100, progress: 0, unit: '%' } as Goal,
  entries: { id: uid(), title: '', note: '', area: area === 'work' ? 'mind' : area, date },
  transactions: {
    id: uid(),
    title: '',
    note: '',
    date,
    amount: 0,
    category: 'Food',
    income: false,
  } as Data['transactions'][number],
  people: { id: uid(), title: '', note: '', relation: '', date, interval: 14 },
  areas: { id: uid(), title: '', note: '', icon: 'star', color: 'violet' } as Area,
})
function localCurrency() {
  const values: Record<string, Settings['currency']> = {
    IN: 'INR',
    GB: 'GBP',
    DE: 'EUR',
    FR: 'EUR',
    ES: 'EUR',
    IT: 'EUR',
    CA: 'CAD',
    AU: 'AUD',
    BR: 'BRL',
    JP: 'JPY',
    SG: 'SGD',
  }
  return values[new Intl.Locale(Intl.DateTimeFormat().resolvedOptions().locale).region ?? ''] ?? 'USD'
}
export function fresh(today = dayKey(), starter = true): Data {
  const s: Data = {
    version: 1,
    settings: {
      name: '',
      theme: 'Light',
      currency: localCurrency(),
      budget: 0,
      clock24: false,
      reminders: false,
      model: '',
    },
    areas: baseAreas.map((a) => ({ ...a })),
    tasks: [],
    habits: [],
    goals: [],
    entries: [],
    people: [],
    transactions: [],
    health: {},
    focus: {},
  }
  if (starter) {
    for (const [title, time, area, duration] of [
      ['Choose priorities for the day', '09:00', 'work', 15],
      ['Take a walk outside', '12:30', 'health', 20],
      ['Check in with a friend', '17:00', 'people', 15],
      ['Read a chapter', '20:00', 'learning', 30],
    ] as const)
      s.tasks.push({ ...newItems(today, area).tasks, title, time, duration, id: 'starter-' + area })
    for (const [title, area, icon, color] of [
      ['Drink water', 'health', 'water', 'blue'],
      ['Meditate', 'mind', 'flower', 'violet'],
      ['Exercise', 'health', 'dumbbell', 'orange'],
      ['Read', 'learning', 'book', 'mint'],
    ] as const)
      s.habits.push({
        ...newItems(today, area).habits,
        title,
        icon,
        color,
        id: 'starter-habit-' + area + '-' + icon,
      })
  }
  return s
}
export function areaOf(data: Data, id: string) {
  return data.areas.find((a) => a.id === id) ?? data.areas[0]
}
export const taskOrder = (a: Task, b: Task) =>
  a.date.localeCompare(b.date) ||
  (a.time || '25').localeCompare(b.time || '25') ||
  Number(b.priority) - Number(a.priority)
export const tasksOn = (s: Data, date: string) => s.tasks.filter((t) => t.date === date).sort(taskOrder)
export const scheduled = (h: Habit, d: string) => d >= h.start && h.weekdays.includes(localDate(d).getDay())
export const habitsOn = (s: Data, d: string) => s.habits.filter((h) => scheduled(h, d))
export function streak(h: Habit, today: string) {
  const hits = new Set(h.checks)
  let n = 0
  for (let d = today; d >= h.start; d = addDays(d, -1)) {
    if (!scheduled(h, d)) continue
    if (hits.has(d)) n++
    else if (d !== today) break
  }
  return n
}
export const dueDate = (p: Data['people'][number]) => addDays(p.date, p.interval)
export const pct = (n: number, total: number) => (total ? Math.min(100, Math.round((100 * n) / total)) : 0)
export const money = (n: number, currency: string) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
export function totals(rows: Data['transactions']) {
  const cents = (isIncome: boolean) =>
    rows.filter((r) => r.income === isIncome).reduce((acc, r) => acc + Math.round(r.amount * 100), 0)
  const income = cents(true),
    spent = cents(false)
  return { income: income / 100, spent: spent / 100, net: (income - spent) / 100 }
}
export const inMonth = (s: Data, date: string) =>
  s.transactions.filter((r) => r.date.startsWith(date.slice(0, 7)))
export function weekly(s: Data, through: string) {
  const week = days(addDays(through, -6))
  const tasks = s.tasks.filter((t) => week.includes(t.date))
  const attempts = week.flatMap((d) => habitsOn(s, d).map((h) => h.checks.includes(d)))
  const moods = week.map((d) => s.health[d]?.mood).filter(Boolean)
  return {
    week,
    tasks,
    done: tasks.filter((t) => t.done).length,
    habits: attempts.length,
    hits: attempts.filter(Boolean).length,
    mood: moods.length ? (moods.reduce((a, b) => a + b) / moods.length).toFixed(1) : '—',
    minutes: week.reduce((a, d) => a + (s.focus[d] || 0), 0),
  }
}
export function alerts(s: Data, today: string) {
  return [
    ...s.tasks
      .filter((t) => !t.done && t.date < today)
      .sort(taskOrder)
      .map((t) => ({ kind: 'tasks' as const, id: t.id, title: t.title, label: 'Overdue', date: t.date })),
    ...s.goals
      .filter((g) => g.progress < g.target && g.date && g.date <= addDays(today, 3))
      .map((g) => ({ kind: 'goals' as const, id: g.id, title: g.title, label: 'Goal due', date: g.date })),
    ...s.people
      .filter((p) => dueDate(p) <= today)
      .map((p) => ({
        kind: 'people' as const,
        id: p.id,
        title: p.title,
        label: 'Reconnect',
        date: dueDate(p),
      })),
    ...tasksOn(s, today)
      .filter((t) => !t.done && t.time)
      .map((t) => ({ kind: 'tasks' as const, id: t.id, title: t.title, label: t.time, date: t.date })),
  ]
}
export const daysSince = (date: string, today: string) => {
  const n = distance(date, today)
  return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n + ' days ago'
}
