import { addDays, currentMinutes, fromMinutes, localDate, toMinutes, dayKey } from '../dates'
import {
  newItems,
  taskOrder,
  type Task,
  type Collection,
  type Data,
  type Item,
  type Check,
  type Area,
} from '../model'
import type { Match } from './examples'

const names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const datePattern =
  /\b(?:the day after tomorrow|in \d{1,3} days?|today|tomorrow|yesterday|tonight|\d{4}-\d\d-\d\d|(?:next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i
export function parseDay(input: string, today: string) {
  const term = input.match(datePattern)?.[0].toLowerCase() || ''
  if (term === 'the day after tomorrow') return addDays(today, 2)
  if (term.startsWith('in ')) return addDays(today, Number(term.split(' ')[1]))
  if (term === 'tomorrow') return addDays(today, 1)
  if (term === 'yesterday') return addDays(today, -1)
  if (/^\d/.test(term) && term >= '1900-01-01' && term <= '2199-12-31' && dayKey(localDate(term)) === term)
    return term
  const index = names.indexOf(term.replace('next ', ''))
  if (index >= 0) {
    const delta = (index - localDate(today).getDay() + 7) % 7
    return addDays(today, delta || 7)
  }
  return today
}
export function parseTask(input: string, today: string, area: string): Task {
  const date = parseDay(input, today)
  let time = '',
    duration = 30
  const title = input
    .replace(/^(?:please )?(?:remind me to|i need to|i have to|add|create|schedule|plan|new)\s+/i, '')
    .replace(/^(?:an? |new )*(?:task|event|reminder)\b[: ]*(?:to |for )?/i, '')
    .replace(new RegExp('(?:\\b(?:on|for) )?' + datePattern.source, 'i'), '')
    .replace(/\b(?:at )?(noon|midnight)\b/i, (_, label) => {
      time = label.toLowerCase() === 'noon' ? '12:00' : '00:00'
      return ''
    })
    .replace(/\bfor (\d{1,3}) ?(minutes?|mins?|hours?|hrs?)\b/i, (_, n, unit) => {
      duration = Math.min(1440, Math.max(1, +n * (/^h/i.test(unit) ? 60 : 1)))
      return ''
    })
    .replace(/\b(?:(?:at|by)\s+)?(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\b/gi, (match, h, m, period) => {
      if (time || (!period && !m && !/^(at|by)/i.test(match)) || +h > 23 || (period && (+h > 12 || +h < 1)))
        return match
      time = fromMinutes((period ? (+h % 12) + (/pm/i.test(period) ? 12 : 0) : +h) * 60 + Number(m || 0))
      return ''
    })
    .replace(/\b(?:high priority|urgent)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[,.:;]+$/, '')
  return {
    ...newItems(date, area).tasks,
    title: title.charAt(0).toUpperCase() + title.slice(1),
    time,
    duration,
    priority: /\b(urgent|high priority)\b/i.test(input),
    kind: /\b(event|meeting|appointment)\b/i.test(input) ? 'event' : 'task',
  }
}
export function inferArea(text: string, match: Match | null) {
  const hints: Record<string, RegExp> = {
    people: /\b(mom|mum|dad|parents|friend|sister|brother|family|grandma|grandpa)\b/i,
    health: /\b(dentist|doctor|clinic|prescription|gym|walk|yoga|workout|exercise|jog|run|sleep)\b/i,
    money: /\b(pay|bills?|rent|budget|taxes|salary|savings)\b/i,
    learning: /\b(read|study|books?|learn|course|lessons?|class)\b/i,
    home: /\b(laundry|dishes|house|groceries|repairs|kitchen)\b/i,
    work: /\b(meeting|client|deadline|office|presentation|report)\b/i,
    mind: /\b(meditate|meditation|mindfulness|breathe)\b/i,
  }
  return Object.keys(hints).find((a) => hints[a].test(text)) || match?.area || 'work'
}
export function categoryHint(text: string): Data['transactions'][number]['category'] | undefined {
  const hints: Partial<Record<Data['transactions'][number]['category'], RegExp>> = {
    Food: /\b(lunch|cafe|coffee|dining|restaurant|dinner|grocer(?:y|ies)|food|breakfast|snacks?)\b/i,
    Housing: /\b(rent|mortgage|housing)\b/i,
    Travel: /\b(travel|trip|uber|flight|taxi|bus|train|fuel|gas)\b/i,
    Health: /\b(health|doctor|medical|hospital|pharmacy|gym)\b/i,
    Bills: /\b(bills?|electricity|internet|utilities)\b/i,
    Learning: /\b(learning|course|books?|tuition)\b/i,
    Shopping: /\b(clothes|shopping|shoes)\b/i,
    Entertainment: /\b(entertainment|movies?|concert|netflix)\b/i,
    Giving: /\b(charity|donation|giving)\b/i,
    Freelance: /\b(freelance)\b/i,
  }
  return (Object.keys(hints) as (keyof typeof hints)[]).find((c) => hints[c]?.test(text))
}

// Health drafts are daily totals. The check-in dialog displays existing values
// alongside the proposal so a second message never silently overwrites a day.
export function healthDraft(text: string, today: string) {
  if (
    !/^(?:(?:i )?(?:slept|drank|walked|ran|exercised|feel)|log|record|check[- ]?in|my mood is)\b/i.test(
      text,
    ) ||
    text.includes('?')
  )
    return
  const date = parseDay(text, today)
  if (date > today) return
  const patch: Partial<Check> = {}
  const sleep = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|h|hrs?)\b/i)
  if (sleep && /slept|sleep/i.test(text) && +sleep[1] <= 24 && (+sleep[1] * 4) % 1 === 0)
    patch.sleep = +sleep[1]
  const glasses = text.match(/\b(\d+)\s*(?:glasses|glass|cups?)\b/i)
  if (glasses && /drank|water/i.test(text) && +glasses[1] <= 100) patch.water = +glasses[1]
  const move = text.match(/\b(\d+)\s*(?:minutes?|mins?)\b/i)
  if (move && /walk|move|ran|exercise|workout|yoga/i.test(text) && +move[1] <= 1440) patch.move = +move[1]
  const mood = text.match(/\b(?:feel(?:ing)?|mood(?: is)?)\s+(rough|low|okay|good|great)\b/i)
  if (mood) patch.mood = ['rough', 'low', 'okay', 'good', 'great'].indexOf(mood[1].toLowerCase()) + 1
  if (Object.keys(patch).length) return { date, patch }
}
export type Draft = { kind: Collection; item: Item }
export function draft(input: string, today: string, match: Match | null): Draft | undefined {
  const date = parseDay(input, today),
    area = inferArea(input, match),
    defaults = newItems(date, area)
  const text = input.trim().replace(/^(?:please |can you |could you )+/i, '')
  const stripped = text.replace(
    /^(?:add|create|new|log|record|save|start|set|make|write|track|set up)(?:\s+(?:an?|new|my))*\s+/i,
    '',
  )
  const amount = text.replace(datePattern, '').match(/(?:[$€£₹]\s*)?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/)
  if (
    /^(?:(?:i )?(?:paid|spent|received|earned)\b|(?:an? )?(?:expense|income|transaction)\b)/i.test(stripped)
  ) {
    const income = /\b(income|earned|received)\b/i.test(stripped)
    const title = stripped
      .replace(datePattern, '')
      .replace(/^(?:an? |i )?(?:spent|paid|earned|income|received|expense|transaction)\b[: ]*/i, '')
      .replace(amount?.[0] || '', '')
      .trim()
      .replace(/^(?:on |for |from )/i, '')
      .trim()
    return {
      kind: 'transactions',
      item: {
        ...defaults.transactions,
        income,
        title,
        amount: Number(amount?.[1].replaceAll(',', '') || 0),
        category: categoryHint(text) ?? (income ? 'Salary' : 'Other'),
      },
    }
  }
  if (/^(habit|daily habit|routine)\b/i.test(stripped) || /\b(every day|daily)$/i.test(stripped)) {
    const title = stripped
      .replace(/^(daily habit|habit|routine|remind me to)[: ]*/i, '')
      .replace(/ (every day|daily|on weekdays|on weekends)$/i, '')
    const weekdays = /weekdays$/i.test(stripped)
      ? [1, 2, 3, 4, 5]
      : /weekends$/i.test(stripped)
        ? [6, 0]
        : defaults.habits.weekdays
    const style: Pick<Area, 'icon' | 'color'> =
      area === 'learning'
        ? { icon: 'book', color: 'blue' }
        : area === 'health'
          ? { icon: 'heart', color: 'mint' }
          : { icon: 'leaf', color: 'violet' }
    return { kind: 'habits', item: { ...defaults.habits, ...style, title, weekdays } }
  }
  if (/^(goal|target|my goal)\b/i.test(stripped)) {
    const title = stripped.replace(/^(goal|target|my goal)[: ]*(is to |to )?/i, '')
    const target = title.match(
      /\b([1-9]\d{0,7})\s+(books?|km|miles?|pages?|hours?|lessons?|sessions?|days?|steps?|classes|chapters?|workouts?)\b/i,
    )
    return {
      kind: 'goals',
      item: {
        ...defaults.goals,
        area,
        title,
        ...(target ? { target: Number(target[1]), unit: target[2] } : {}),
        date: datePattern.test(text) ? date : '',
      },
    }
  }
  if (/^(person|contact)\b/i.test(stripped))
    return {
      kind: 'people',
      item: { ...defaults.people, title: stripped.replace(/^(person|contact)[: ]*/i, '') },
    }
  if (/^(journal entry|note|journal:|reflection:)\b|^(journal|note):/i.test(stripped)) {
    return {
      kind: 'entries',
      item: {
        ...defaults.entries,
        title: 'Reflection',
        note: stripped.replace(/^(journal entry|journal|reflection|note)[: ]*/i, ''),
      },
    }
  }
  if (
    /^(?:add|new|create|remind me to|i need to|i have to|schedule|task\b|event\b)\b/i.test(text) ||
    (!text.includes('?') &&
      (/\b(at \d|\d{1,2}(:\d{2})? ?[ap]m)\b/i.test(text) ||
        (match?.intent === 'addTask' && match.score > 0.55)))
  ) {
    return { kind: 'tasks', item: parseTask(text, today, area) }
  }
}
export type Slot = { id: string; title: string; time: string; previous: string; date: string }
export function suggestPlan(s: Data, date: string, today: string, now = currentMinutes()) {
  const open = s.tasks.filter((t) => !t.done)
  const candidates = open
    .filter((t) => (t.date === date && !t.time) || (date === today && t.date < today && t.kind === 'task'))
    .sort((a, b) => Number(b.priority) - Number(a.priority) || taskOrder(a, b))
  const busy = open
    .filter((t) => t.date === date && t.time)
    .map((t) => [toMinutes(t.time), toMinutes(t.time) + t.duration])
    .sort((a, b) => a[0] - b[0])
  const start = date === today ? Math.max(480, Math.ceil((now + 1) / 15) * 15) : 480
  const slots: Slot[] = []
  if (date >= today)
    for (const t of candidates.slice(0, 12)) {
      let time = start
      for (const [a, b] of busy) {
        if (time + t.duration <= a) break
        if (time < b) time = Math.ceil(b / 5) * 5
      }
      if (time + t.duration > 21 * 60) continue
      slots.push({ id: t.id, title: t.title, time: fromMinutes(time), previous: t.date, date })
      busy.push([time, time + t.duration + 5])
      busy.sort((a, b) => a[0] - b[0])
    }
  return slots
}
