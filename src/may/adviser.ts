import { fmt, relativeDate, timeText, monthStart, monthName } from '../dates'
import {
  type Data,
  type Check,
  type Page,
  type Collection,
  type Item,
  weekly,
  tasksOn,
  habitsOn,
  dueDate,
  streak,
  pct,
  money,
  totals,
  inMonth,
  moods,
  newItems,
  taskOrder,
} from '../model'
import { draft, parseDay, healthDraft, categoryHint, suggestPlan, type Draft, type Slot } from './plan'
import type { Match, Intent } from './examples'

export type Action = { label: string } & (
  | { type: 'page'; page: Page }
  | { type: 'edit'; kind: Collection; id: string }
  | { type: 'draft'; draft: Draft }
  | { type: 'slots'; slots: Slot[] }
  | { type: 'check'; date?: string; patch?: Partial<Check> }
  | { type: 'focus' }
)
export type Reply = { body: string; actions: Action[] }
export type RecordLink = { kind: Collection; item: Item }
export function records(s: Data): RecordLink[] {
  const groups: Collection[] = ['tasks', 'goals', 'people', 'entries', 'habits', 'transactions', 'areas']
  return groups.flatMap((kind) => [...s[kind]].reverse().map((item) => ({ kind, item })))
}
export function documents(s: Data) {
  const groups: Collection[] = ['tasks', 'goals', 'people', 'entries', 'habits', 'transactions']
  return groups.flatMap((kind) =>
    s[kind].slice(-8).map((r) => ({ id: r.id, text: (r.title + ' ' + r.note).trim().slice(0, 200) })),
  )
}
const page = (page: Page): Action => ({ type: 'page', page, label: 'Open ' + page })
const edit = (kind: Collection, item: Item): Action => ({
  type: 'edit',
  kind,
  id: item.id,
  label: item.title,
})
const response = (body: string, ...actions: Action[]) => ({ body, actions })
const create = (draft: Draft, label: string): Action => ({ type: 'draft', draft, label })
const check: Action = { type: 'check', label: 'Check in' }
const focus: Action = { type: 'focus', label: 'Start a focus session' }
const fallbackIntent = (t: string): Intent | undefined => {
  const signals: Partial<Record<Intent, RegExp>> = {
    money: /spending|budget|financ|spent|money|income|expense|balance in my account/,
    balance: /balance|neglect|life areas/,
    habits: /habit|streak|routine/,
    goals: /goal|milestone|target/,
    health: /health|water|sleep|mood|exercise|wellness|feeling/,
    people: /reconnect|relationship|keep in touch|friends|family|contact/,
    reflect: /journal|reflect|gratitude/,
    rest: /stress|exhaust|anxious|tired|relax/,
    review: /review|week|accomplish|productiv|summary|recap/,
    next: /prioriti|focus|next task|overwhelm|do next/,
    plan: /plan|agenda|schedule|task|today|tomorrow/,
    help: /^(hi|hey|hello|help|what can you do)\b/,
  }
  return (Object.keys(signals) as Intent[]).find((k) => signals[k]?.test(t))
}
export function advise(s: Data, input: string, today: string, match: Match | null): Reply {
  const text = input.trim().toLowerCase()
  const date = parseDay(text, today),
    week = weekly(s, today)
  const health = healthDraft(input, today)
  if (health)
    return response(
      'I prepared your check-in for ' + fmt(health.date) + '. Confirm the full-day totals before saving.',
      { type: 'check', label: 'Review check-in', ...health },
    )
  const creation = draft(input, today, match)
  if (creation)
    return response(
      'I prepared a draft. Review the details and save when you’re happy with it.',
      create(creation, 'Review draft'),
    )
  const find =
    /^(?:find|look up|search|show me (?:my )?(?:notes|entries) (?:about|on)|remember)\s+(?:for )?(.+)/i.exec(
      text,
    )
  const expenseQuery =
    /\b(spend|spent|cost|pay|paid|spending|expenses?)\b/.test(text) &&
    /\b(how|when|where|what|total|show|review|analyze|my)\b/.test(text)
  const intent = expenseQuery
    ? 'money'
    : match && match.score >= 0.5
      ? match.intent
      : (fallbackIntent(text) ?? (match && match.score >= 0.34 ? match.intent : undefined))
  if (find || !intent) {
    const term = find?.[1] || text
    const results = records(s)
      .map(({ kind, item }) => ({
        kind,
        item,
        score: (item.title + ' ' + item.note).toLowerCase().includes(term)
          ? 1
          : match?.hits.find((h) => h.id === item.id)?.score || 0,
      }))
      .filter((r) => r.score >= 0.32)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
    if (results.length)
      return response(
        'Here are the closest matches I found in your space.',
        ...results.map((r) => edit(r.kind, r.item)),
      )
    if (find)
      return response(
        'I couldn’t find a close match. Try a shorter phrase or use Search to browse all your records.',
      )
  }
  const agenda = tasksOn(s, date).filter((t) => !t.done),
    clock = (t: string) => timeText(t, s.settings.clock24)
  const day = relativeDate(date, today)
  const amount = (n: number) => money(n, s.settings.currency)
  const blank = newItems(date)
  switch (intent) {
    case 'plan': {
      const slots = suggestPlan(s, date, today)
      const past = s.tasks.filter((t) => !t.done && t.date < today).length
      const lines = agenda
        .slice(0, 10)
        .map((t) => clock(t.time) + '  ·  ' + t.title + (t.priority ? '  ★' : ''))
      const msg = [
        day +
          (agenda.length
            ? ' — ' + agenda.length + ' open item' + (agenda.length === 1 ? '' : 's') + '.'
            : ' — your schedule is clear.'),
        lines.join('\n'),
        date === today && past ? past + ' overdue. Review them before adding more.' : '',
        slots.length
          ? 'I found room for ' +
            slots.length +
            ' unscheduled or overdue item' +
            (slots.length === 1 ? '' : 's') +
            ' before 9 PM. You can review the proposed times.'
          : '',
      ].filter(Boolean)
      return response(
        msg.join('\n\n'),
        ...(slots.length ? [{ type: 'slots', slots, label: 'Review times' } as Action] : []),
        page('Planner'),
        create({ kind: 'tasks', item: blank.tasks }, 'Add a task'),
      )
    }
    case 'next': {
      const items = s.tasks
        .filter((t) => !t.done && t.date <= date && t.kind === 'task')
        .sort((a, b) => Number(b.priority) - Number(a.priority) || taskOrder(a, b))
      const t = items[0]
      if (!t)
        return response(
          'No open tasks are due. Take a break or choose one small step toward a goal.',
          page('Goals'),
          page('Habits'),
        )
      return response(
        'Start with “' +
          t.title +
          '”. ' +
          (t.priority
            ? 'You marked it as a priority.'
            : t.date < today
              ? 'It’s overdue.'
              : 'It’s first on your list.') +
          ' Set aside ' +
          t.duration +
          ' minutes. Write down the first concrete step and do just that before checking anything else.',
        edit('tasks', t),
        focus,
      )
    }
    case 'habits': {
      const pending = habitsOn(s, date).filter((h) => !h.checks.includes(date))
      const best = s.habits.map((h) => ({ h, n: streak(h, today) })).sort((a, b) => b.n - a.n)[0]
      return response(
        [
          pending.length
            ? day + ' — ' + pending.map((h) => h.title).join(', ') + ' still open.'
            : habitsOn(s, date).length
              ? 'Every scheduled habit is complete.'
              : 'No habits scheduled for ' + day.toLowerCase() + '.',
          week.habits
            ? 'Last 7 days · ' +
              week.hits +
              ' of ' +
              week.habits +
              ' check-ins (' +
              pct(week.hits, week.habits) +
              '%).'
            : '',
          best?.n
            ? 'Longest active streak · ' + best.h.title + ' (' + best.n + ' scheduled days).'
            : 'Try pairing a small habit with something you already do, like reading after breakfast.',
        ]
          .filter(Boolean)
          .join('\n\n'),
        page('Habits'),
      )
    }
    case 'goals': {
      const open = s.goals
        .filter((g) => g.progress < g.target)
        .sort((a, b) => (a.date || 'z').localeCompare(b.date || 'z'))
      const list = open
        .slice(0, 6)
        .map(
          (g) => g.title + ' · ' + pct(g.progress, g.target) + '%' + (g.date ? ' · due ' + fmt(g.date) : ''),
        )
      const first = open[0]
      if (!first)
        return response(
          s.goals.length
            ? 'All your goals are complete. What’s next?'
            : 'Pick one measurable outcome. Set a target and choose a first step small enough to do today.',
          create({ kind: 'goals', item: blank.goals }, 'Set a goal'),
        )
      const step = s.tasks.filter((t) => !t.done && t.goal === first.id).sort(taskOrder)[0]
      return response(
        list.join('\n') +
          '\n\n' +
          (step
            ? 'Your next step is “' + step.title + '”.'
            : 'Add one small step toward “' + first.title + '”.'),
        step
          ? edit('tasks', step)
          : create(
              { kind: 'tasks', item: { ...blank.tasks, goal: first.id, area: first.area } },
              'Add a step',
            ),
        page('Goals'),
      )
    }
    case 'people': {
      const sorted = [...s.people].sort((a, b) => dueDate(a).localeCompare(dueDate(b)))
      const person = sorted[0]
      if (!person)
        return response(
          'Add someone you want to stay close to and choose how often you’d like to catch up.',
          create({ kind: 'people', item: blank.people }, 'Add a person'),
        )
      return response(
        (dueDate(person) <= today ? 'Time to reconnect with ' : 'Your next check-in is with ') +
          person.title +
          '. You last connected on ' +
          fmt(person.date) +
          '.\n\nTry a message like “You crossed my mind today. How have you been?”',
        create(
          {
            kind: 'tasks',
            item: {
              ...blank.tasks,
              area: 'people',
              title: 'Catch up with ' + person.title,
              date: dueDate(person) < today ? today : dueDate(person),
            },
          },
          'Plan a catch-up',
        ),
        page('People'),
      )
    }
    case 'money': {
      const month = /last month/.test(text) ? monthStart(today, -1) : date
      const category = categoryHint(text)
      const byDay = /\b(yesterday|today|tomorrow)\b/.test(text)
      const thisWeek = /this week|last (?:7|seven) days/.test(text)
      const period = byDay ? fmt(date) : thisWeek ? 'Last 7 days' : monthName(month)
      const entries = byDay
        ? s.transactions.filter((t) => t.date === date)
        : thisWeek
          ? s.transactions.filter((t) => week.week.includes(t.date))
          : inMonth(s, month)
      if (category && expenseQuery) {
        const filtered = entries.filter((t) => t.category === category && !t.income)
        const spend = totals(filtered).spent
        return response(
          period +
            ' · ' +
            category +
            '\n\n' +
            (filtered.length
              ? amount(spend) +
                ' spent across ' +
                filtered.length +
                (filtered.length === 1 ? ' transaction.' : ' transactions.')
              : 'No expenses recorded in this category.'),
          page('Finances'),
        )
      }
      const { spent, income, net } = totals(entries)
      if (!entries.length)
        return response(
          'No transactions for ' + period + ' yet. Log income and expenses to see where your money goes.',
          create({ kind: 'transactions', item: blank.transactions }, 'Log a transaction'),
          page('Finances'),
        )
      const cats = Array.from(new Set(entries.filter((t) => !t.income).map((t) => t.category)))
        .map((name) => ({ name, value: totals(entries.filter((t) => t.category === name)).spent }))
        .sort((a, b) => b.value - a.value)
      const left = s.settings.budget - spent
      return response(
        [
          period + ' · ' + amount(income) + ' in, ' + amount(spent) + ' out. Net ' + amount(net) + '.',
          cats
            .slice(0, 4)
            .map((c) => c.name + ' · ' + amount(c.value))
            .join('\n'),
          byDay || thisWeek
            ? ''
            : s.settings.budget
              ? amount(Math.abs(left)) + (left < 0 ? ' over budget.' : ' left in your monthly budget.')
              : 'Set a monthly budget to compare against your spending.',
        ]
          .filter(Boolean)
          .join('\n\n'),
        page('Finances'),
      )
    }
    case 'health': {
      const logged = week.week.map((d) => s.health[d]).filter(Boolean)
      if (!logged.length)
        return response(
          'No check-ins over the past seven days. Record your mood, sleep, water and movement to see patterns.',
          check,
          page('Health'),
        )
      const mean = (field: 'water' | 'sleep' | 'move') => {
        const entries = logged.filter((e) => e[field] > 0)
        return entries.length ? (entries.reduce((a, e) => a + e[field], 0) / entries.length).toFixed(1) : '—'
      }
      return response(
        'Last 7 days · averages from recorded values\n\nMood  ' +
          week.mood +
          ' / 5\nSleep  ' +
          mean('sleep') +
          ' h\nWater  ' +
          mean('water') +
          ' glasses\nMovement  ' +
          mean('move') +
          ' min\n\n' +
          (s.health[today]?.mood
            ? 'You described today as “' + moods[s.health[today].mood - 1] + '”. What helped?'
            : 'Take a moment to check in today.'),
        check,
        page('Health'),
      )
    }
    case 'reflect': {
      const done = tasksOn(s, date).find((t) => t.done)
      const prompt = done
        ? 'What helped you finish “' + done.title + '”, and how could you make it easier next time?'
        : 'What gave you energy today, what drained it, and what would you like to change tomorrow?'
      return response(
        prompt,
        create(
          { kind: 'entries', item: { ...blank.entries, title: 'Daily reflection', note: prompt + '\n\n' } },
          'Write a reflection',
        ),
      )
    }
    case 'review':
      return response(
        'The past seven days · ' +
          fmt(week.week[0]) +
          ' – ' +
          fmt(today) +
          '\n\n' +
          week.done +
          ' of ' +
          week.tasks.length +
          ' planned items completed\n' +
          week.hits +
          ' of ' +
          week.habits +
          ' habit check-ins\n' +
          week.minutes +
          ' minutes focused\n' +
          s.entries.filter((e) => week.week.includes(e.date)).length +
          ' journal entries\n\n' +
          (week.tasks.some((t) => !t.done)
            ? 'Review unfinished tasks. Pick one to carry forward and let go of what no longer matters.'
            : 'Choose a small win you’d like to repeat next week.'),
        page('Insights'),
        page('Planner'),
      )
    case 'balance': {
      const counts = s.areas
        .map((a) => ({
          a,
          n:
            week.tasks.filter((t) => t.area === a.id).length +
            s.entries.filter((e) => e.area === a.id && week.week.includes(e.date)).length +
            s.habits
              .filter((h) => h.area === a.id)
              .reduce((n, h) => n + h.checks.filter((d) => week.week.includes(d)).length, 0),
        }))
        .sort((a, b) => b.n - a.n)
      const last = counts.find((c) => !c.n)?.a || counts.at(-1)!.a
      return response(
        (counts[0].n
          ? counts[0].a.title + ' had the most plans, habit check-ins and journal entries this week. '
          : '') +
          'One quieter area is ' +
          last.title +
          '. If it matters to you this week, try this small step.\n\n' +
          (last.note || 'Set aside a few minutes for ' + last.title + '.'),
        create(
          { kind: 'tasks', item: { ...blank.tasks, area: last.id, title: last.note.slice(0, 180) } },
          'Plan a step',
        ),
        page('Life areas'),
      )
    }
    case 'rest':
      return response(
        'Let’s take a pause. Set down your task, relax your shoulders, and notice three things around you. When you feel ready, choose just one small next step. What could wait until tomorrow?',
        check,
        page('Planner'),
      )
    case 'addGoal':
    case 'addHabit':
    case 'addPerson':
    case 'addEntry':
    case 'addTransaction':
    case 'addTask': {
      const kind = (
        {
          addGoal: 'goals',
          addHabit: 'habits',
          addPerson: 'people',
          addEntry: 'entries',
          addTransaction: 'transactions',
          addTask: 'tasks',
        } as const
      )[intent]
      return response(
        'Let’s fill in the details together.',
        create({ kind, item: blank[kind] }, 'Create draft'),
      )
    }
    default:
      return response(
        'I’m May. I can help plan your day, find entries, review spending and spot patterns. Try “Add a walk tomorrow at 6 pm”, “Find books” or “Review my week”. For open-ended conversation, connect a local Ollama model in Settings.',
        page('Planner'),
        page('Settings'),
      )
  }
}
