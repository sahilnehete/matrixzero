import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addDays,
  occurrences,
  dayKey,
  distance,
  fromMinutes,
  localDate,
  monthStart,
  timeText,
  toMinutes,
  weekStart,
} from '../src/dates'
import {
  alerts,
  blankCheck,
  dueDate,
  fresh,
  habitsOn,
  inMonth,
  newItems,
  pct,
  streak,
  totals,
  weekly,
  workspaceSchema,
} from '../src/model'
import { advise } from '../src/may/adviser'
import { draft, parseDay, parseTask, suggestPlan } from '../src/may/plan'
import { tokenize } from '../src/may/encoder'

const today = '2026-12-26'
test('local dates survive leap years, Monday boundaries and daylight saving time', () => {
  assert.equal(dayKey(localDate(today)), today)
  assert.equal(addDays('2024-02-28', 1), '2024-02-29')
  assert.equal(weekStart('2027-01-03'), '2026-12-28')
  assert.equal(weekStart('2027-01-04'), '2027-01-04')
  assert.equal(monthStart('2026-12-31', 1), '2027-01-01')
  assert.equal(distance('2026-03-07', '2026-03-09'), 2)
  assert.equal(distance('2026-10-31', '2026-11-02'), 2)
  assert.equal(timeText('00:00'), '12:00 AM')
  assert.equal(timeText('12:30'), '12:30 PM')
  assert.equal(timeText('14:45', true), '14:45')
  assert.equal(fromMinutes(toMinutes('21:35')), '21:35')
})
test('fresh space has editable starters without fictional history', () => {
  const s = fresh(today)
  assert.deepEqual(workspaceSchema.parse(JSON.parse(JSON.stringify(s))), s)
  assert.equal(s.areas.length, 12)
  assert.equal(s.tasks.length, 4)
  assert.equal(weekly(s, today).hits, 0)
  assert.equal(weekly(s, today).done, 0)
  assert.equal(s.transactions.length, 0)
  assert.equal(fresh(today, false).tasks.length, 0)
})
test('reject invalid backups, dangling relationships and duplicate IDs', () => {
  const s = fresh(today)
  assert.ok(!workspaceSchema.safeParse({ ...s, version: 2 }).success)
  assert.ok(!workspaceSchema.safeParse({ ...s, health: { '2025-02-29': blankCheck() } }).success)
  assert.ok(!workspaceSchema.safeParse({ ...s, health: { [today]: { ...blankCheck(), sleep: 25 } } }).success)
  for (const task of [
    { goal: 'missing' },
    { area: 'missing' },
    { time: '25:00' },
    { time: '07:30:23' },
    { date: '2026-12-32' },
    { duration: 0 },
  ]) {
    assert.ok(!workspaceSchema.safeParse({ ...s, tasks: [{ ...s.tasks[0], ...task }] }).success)
  }
  assert.ok(!workspaceSchema.safeParse({ ...s, tasks: [s.tasks[0], s.tasks[0]] }).success)
})
test('scheduled habits skip rest days, allow today to be pending, and stop on a miss', () => {
  const s = fresh(today, false)
  const h = {
    ...newItems('2026-12-01').habits,
    title: 'Go for a run',
    weekdays: [1, 3, 5],
    checks: ['2026-12-21', '2026-12-23', '2026-12-25'],
  }
  s.habits.push(h)
  assert.equal(streak(h, today), 3)
  assert.equal(streak(h, '2026-12-28'), 3)
  assert.equal(streak(h, '2026-12-29'), 0)
  assert.equal(habitsOn(s, today).length, 0)
  assert.equal(weekly(s, today).hits, 3)
  assert.equal(weekly(s, today).habits, 3)
})
test('finances sum cents and isolate months', () => {
  const s = fresh(today, false),
    r = newItems(today).transactions
  s.transactions = [
    { ...r, amount: 0.1 },
    { ...r, amount: 0.2 },
    { ...r, amount: 0.01, income: true },
    { ...r, amount: 12, date: '2026-11-30' },
  ]
  assert.deepEqual(totals(inMonth(s, today)), { spent: 0.3, income: 0.01, net: -0.29 })
  assert.equal(pct(110, 100), 100)
  assert.equal(pct(0, 0), 0)
})
test('reminders only include actionable records', () => {
  const s = fresh(today, false)
  const old = newItems(addDays(today, -7))
  s.people.push({ ...old.people, interval: 7 })
  assert.equal(dueDate(s.people[0]), today)
  s.tasks.push(old.tasks, { ...old.tasks, done: true })
  s.goals.push({ ...old.goals, date: today }, { ...old.goals, progress: 100, date: today })
  assert.deepEqual(
    alerts(s, today).map((a) => a.kind),
    ['tasks', 'goals', 'people'],
  )
})
test('WordPiece accepts known subwords, clips input and handles specials', () => {
  assert.deepEqual(
    tokenize('CAFÉ! Unreadable qwerty', { cafe: 12, '!': 55, un: 1, '##read': 2, '##able': 3 }),
    [101, 12, 55, 1, 2, 3, 100, 102],
  )
  assert.equal(tokenize('word '.repeat(500), {}).length, 128)
})
test('May extracts local reminders and distinguishes noon from midnight', () => {
  const task = parseTask('Remind me to call Dad tomorrow at 6 pm for 15 minutes', today, 'people')
  assert.equal(task.title, 'Call Dad')
  assert.equal(task.date, '2026-12-27')
  assert.equal(task.time, '18:00')
  assert.equal(task.duration, 15)
  assert.equal(parseTask('Schedule meeting on Monday at 12 am', today, 'work').time, '00:00')
  assert.equal(parseTask('Schedule coffee at 12 pm', today, 'work').time, '12:00')
  assert.equal(parseDay('Next Friday', today), '2027-01-01')
  assert.equal(parseDay('2027-02-29', today), today)
})
test('May reviews drafts without writing data and matches exact journal text', () => {
  const s = fresh(today, false)
  s.entries.push({ ...newItems(today).entries, title: 'Book list', note: 'Wildflowers' })
  const copy = structuredClone(s)
  const result = advise(s, 'Add task Write chapter tomorrow at 10:00', today, null)
  assert.equal(result.actions[0].type, 'draft')
  assert.equal(advise(s, 'Find wildflowers', today, null).actions[0].label, 'Book list')
  assert.deepEqual(s, copy)
  assert.equal(draft('I spent 19.95 on lunch', today, null)?.item.title, 'lunch')
})
test('scheduling prioritizes important tasks, respects fixed blocks and excludes missed events', () => {
  const s = fresh(today, false),
    t = newItems(today).tasks
  s.tasks = [
    { ...t, id: 'block', time: '08:15', duration: 60 },
    { ...t, id: 'normal' },
    { ...t, id: 'priority', priority: true },
    { ...t, id: 'missed', date: '2026-12-25', kind: 'event' },
  ]
  const slots = suggestPlan(s, today, today, 400)
  assert.deepEqual(
    slots.map((a) => [a.id, a.time]),
    [
      ['priority', '09:15'],
      ['normal', '09:50'],
    ],
  )
  assert.equal(suggestPlan(s, today, today, 1250).length, 0)
})
test('May recognizes dates, numeric titles, life areas and measurable goals', () => {
  const t = draft('Remind me to read 10 pages at 8 pm in 2 days', today, null)
  assert.equal(t?.kind, 'tasks')
  assert.ok(t && 'time' in t.item)
  assert.equal(t.item.area, 'learning')
  assert.equal(t.item.date, '2026-12-28')
  assert.equal(t.item.time, '20:00')
  assert.equal(t.item.title, 'Read 10 pages')
  const g = draft('Set a goal to read 12 books', today, null)
  assert.ok(g && 'unit' in g.item)
  assert.equal(g.item.target, 12)
  assert.equal(g.item.unit, 'books')
  assert.equal(g.item.title, 'read 12 books')
})
test('May drafts health totals for review and filters expense questions by date and category', () => {
  const s = fresh(today, false)
  const check = advise(s, 'I slept 7.5 hours yesterday', today, null)
  assert.deepEqual(check.actions[0], {
    type: 'check',
    label: 'Review check-in',
    date: '2026-12-25',
    patch: { sleep: 7.5 },
  })
  assert.deepEqual(s.health, {})
  s.settings.currency = 'USD'
  s.transactions.push(
    { ...newItems(today).transactions, amount: 20 },
    { ...newItems(today).transactions, category: 'Shopping', amount: 10 },
    { ...newItems(addDays(today, -1)).transactions, amount: 15 },
  )
  assert.match(advise(s, 'How much did I spend on food today?', today, null).body, /\$20 spent/)
  assert.match(advise(s, 'How much did I spend on food this month?', today, null).body, /\$35 spent/)
})
test('repeated plans retain month end, skip weekends and bound the batch', () => {
  assert.deepEqual(occurrences('2028-01-31', 'monthly', 3), ['2028-01-31', '2028-02-29', '2028-03-31'])
  assert.deepEqual(occurrences('2026-12-25', 'weekdays', 3), ['2026-12-25', '2026-12-28', '2026-12-29'])
  assert.throws(() => occurrences(today, 'daily', 53))
  assert.deepEqual(occurrences(today, 'once', 1), [today])
})
