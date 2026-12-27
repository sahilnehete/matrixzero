import { type ReactNode, useState } from 'react'
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Droplets,
  Footprints,
  HeartPulse,
  Minus,
  Moon,
  PenLine,
  Plus,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { useApp } from './state'
import { addDays, days, fmt, longDate, monthName, monthStart, relativeDate } from './dates'
import {
  blankCheck,
  daysSince,
  dueDate,
  habitsOn,
  inMonth,
  money,
  moods,
  pct,
  tasksOn,
  totals,
  weekly,
  type Check as CheckData,
} from './model'
import {
  AddButton,
  Arrows,
  CardHead,
  DateControl,
  Empty,
  Heading,
  IconButton,
  Meter,
  MoodPicker,
  Orb,
  color,
} from './ui'

function Stats({ values }: { values: [string, ReactNode][] }) {
  return (
    <div className="stats">
      {values.map(([label, value]) => (
        <div className="card" key={label}>
          <span>{label}</span>
          <b>{value}</b>
        </div>
      ))}
    </div>
  )
}
function Bars({ range, values, unit = '' }: { range: string[]; values: number[]; unit?: string }) {
  const max = Math.max(1, ...values)
  return (
    <div className="bars">
      {range.map((d, i) => (
        <div key={d} title={longDate(d) + ' · ' + values[i] + unit}>
          <div>
            <i style={{ height: (values[i] / max) * 80 + '%' }}>
              <small>{values[i] || '–'}</small>
            </i>
          </div>
          <span>{fmt(d, { weekday: 'short' })}</span>
        </div>
      ))}
    </div>
  )
}
const metrics = [
  ['sleep', Moon, 'Sleep', 'hours', 0.5, 24, 'violet'],
  ['water', Droplets, 'Water', 'glasses', 1, 100, 'blue'],
  ['move', Footprints, 'Movement', 'minutes', 5, 1440, 'mint'],
] as const
export function Health() {
  const { data, today, date, setDate, show, check, ask } = useApp()
  const entry = data.health[date] || blankCheck(),
    week = days(addDays(date, -6))
  const [metric, setMetric] = useState<'sleep' | 'water' | 'move' | 'mood'>('mood')
  return (
    <>
      <Heading title="Health" detail="A daily record of how you’re doing.">
        <DateControl date={date} max={today} onChange={setDate} />
      </Heading>
      <section className="card health-check">
        <CardHead title={longDate(date)}>
          <button className="secondary" onClick={() => show({ type: 'check', date })}>
            <PenLine size={15} />
            Edit check-in
          </button>
        </CardHead>
        <div className="split wrap">
          <div>
            <strong>
              {entry.mood ? 'Feeling ' + moods[entry.mood - 1].toLowerCase() : 'How do you feel?'}
            </strong>
            {entry.note && <p className="excerpt">{entry.note}</p>}
          </div>
          <MoodPicker value={entry.mood} choose={(mood) => check(date, { mood })} />
        </div>
      </section>
      <div className="grid three metrics section">
        {metrics.map(([key, Icon, label, unit, step, max, hue]) => (
          <section key={key} className="card" style={color(hue)}>
            <div className="split">
              <span className="tile">
                <Icon size={19} />
              </span>
              <strong>{label}</strong>
            </div>
            <div className="split">
              <IconButton
                label={'Decrease ' + label}
                icon={Minus}
                disabled={entry[key] <= 0}
                onClick={() => check(date, { [key]: Math.max(0, entry[key] - step) })}
              />
              <button className="metric-value" onClick={() => show({ type: 'check', date })}>
                <b>{entry[key] || '–'}</b>
                <small>{unit}</small>
              </button>
              <IconButton
                label={'Increase ' + label}
                icon={Plus}
                disabled={entry[key] >= max}
                onClick={() => check(date, { [key]: Math.min(entry[key] + step, max) })}
              />
            </div>
          </section>
        ))}
      </div>
      <section className="card section">
        <CardHead title="Seven-day trend" detail={fmt(week[0]) + ' – ' + fmt(date)}>
          <select
            className="compact"
            aria-label="Trend"
            value={metric}
            onChange={(e) => setMetric(e.target.value as keyof Omit<CheckData, 'note'>)}
          >
            <option value="mood">Mood (1–5)</option>
            {metrics.map(([key, , name, unit]) => (
              <option key={key} value={key}>
                {name} ({unit})
              </option>
            ))}
          </select>
        </CardHead>
        {week.some((d) => data.health[d]?.[metric]) ? (
          <Bars range={week} values={week.map((d) => data.health[d]?.[metric] || 0)} />
        ) : (
          <Empty
            icon={HeartPulse}
            title="No values yet"
            detail="Your chart will appear as you log check-ins."
          />
        )}
      </section>
      <button className="ask-row" onClick={() => ask('How is my health this week?')}>
        <Orb />
        Review my check-ins <ArrowRight size={16} />
      </button>
    </>
  )
}

export function Finances() {
  const { data, date, setDate, show, edit, ask } = useApp()
  const rows = [...inMonth(data, date)].reverse().sort((a, b) => b.date.localeCompare(a.date))
  const { income, spent, net } = totals(rows),
    { budget, currency } = data.settings
  const amount = (n: number) => money(n, currency)
  const categories = [...new Set(rows.filter((r) => !r.income).map((r) => r.category))]
    .map((c) => ({ name: c, n: totals(rows.filter((t) => t.category === c)).spent }))
    .sort((a, b) => b.n - a.n)
  const [filter, setFilter] = useState('All')
  const visible = rows.filter((r) => filter === 'All' || (filter === 'Income') === r.income)
  return (
    <>
      <Heading title="Finances" detail={'Track income and expenses in ' + currency + '.'}>
        <AddButton kind="transactions" />
      </Heading>
      <CardHead title={monthName(date)}>
        <Arrows move={(n) => setDate(monthStart(date, n))} label="month" />
      </CardHead>
      <Stats
        values={[
          ['Net cash flow', amount(net)],
          ['Income', <span className="good">{amount(income)}</span>],
          ['Expenses', amount(spent)],
        ]}
      />
      <div className="grid two section">
        <section className="card budget">
          <CardHead title="Monthly budget">
            <button className="text-btn" onClick={() => show({ type: 'budget' })}>
              {budget ? 'Edit' : 'Set budget'}
            </button>
          </CardHead>
          {budget ? (
            <>
              <b>{amount(Math.abs(budget - spent))}</b>
              <p>
                {spent > budget ? 'over' : 'left of'} {amount(budget)}
              </p>
              <Meter n={spent} total={budget} hue={spent > budget ? 'rose' : 'mint'} />
              <small>{amount(spent)} spent</small>
            </>
          ) : (
            <Empty
              icon={Wallet}
              title="Choose a spending limit"
              detail="Set a recurring monthly budget to see what’s left."
            />
          )}
        </section>
        <section className="card">
          <CardHead title="Spending by category" />
          {categories.map((c, i) => (
            <div key={c.name} className="category">
              <div className="split">
                <span>{c.name}</span>
                <strong>{amount(c.n)}</strong>
              </div>
              <Meter n={c.n} total={spent} hue={['violet', 'blue', 'mint', 'amber', 'rose'][i % 5]} />
            </div>
          ))}
          {!categories.length && <Empty icon={Activity} title="No expenses this month" />}
        </section>
      </div>
      <section className="card section">
        <CardHead title="Transactions">
          <select
            className="compact"
            aria-label="Filter transactions"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {['All', 'Income', 'Expenses'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </CardHead>
        {visible.map((r) => (
          <button className="list-button" key={r.id} onClick={() => edit('transactions', r)}>
            <span className="tile" style={color(r.income ? 'mint' : 'rose')}>
              {r.income ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
            </span>
            <span className="flex-fill">
              <strong>{r.title}</strong>
              <small>
                {r.category} · {fmt(r.date)}
              </small>
            </span>
            <b className={r.income ? 'good' : ''}>
              {r.income ? '+' : '−'}
              {amount(r.amount)}
            </b>
          </button>
        ))}
        {!visible.length && (
          <Empty
            icon={Wallet}
            title="No transactions here"
            detail="Add an expense or income to get started."
          />
        )}
      </section>
      <button className="ask-row" onClick={() => ask('Analyze spending ' + date)}>
        <Orb />
        Review spending with May <ArrowRight size={16} />
      </button>
    </>
  )
}
export function People() {
  const { data, today, edit, save, add } = useApp()
  const list = [...data.people].sort((a, b) => dueDate(a).localeCompare(dueDate(b)))
  return (
    <>
      <Heading title="People" detail="Stay in touch at a rhythm that feels right.">
        <AddButton kind="people" />
      </Heading>
      {!list.length ? (
        <section className="card">
          <Empty
            icon={UsersRound}
            title="Who matters to you?"
            detail="Record the last time you connected and when you’d like a reminder."
          >
            <AddButton kind="people" label="Add someone" />
          </Empty>
        </section>
      ) : (
        <div className="grid two">
          {list.map((p) => (
            <section className="card person" key={p.id}>
              <div className="row">
                <span className="avatar">{p.title[0].toUpperCase()}</span>
                <div className="flex-fill">
                  <strong>{p.title}</strong>
                  <small>{p.relation || 'Personal'}</small>
                </div>
                <IconButton icon={PenLine} label={'Edit ' + p.title} onClick={() => edit('people', p)} />
              </div>
              {p.note && <p className="excerpt">{p.note}</p>}
              <div className="split">
                <span>Last connected</span>
                <b>{daysSince(p.date, today)}</b>
              </div>
              <div className="split">
                <span>Next check-in</span>
                <b className={dueDate(p) <= today ? 'late' : ''}>{relativeDate(dueDate(p), today)}</b>
              </div>
              <div className="actions wrap">
                <button
                  className="secondary"
                  onClick={() =>
                    add('tasks', {
                      title: 'Catch up with ' + p.title,
                      date: dueDate(p) > today ? dueDate(p) : today,
                      area: 'people',
                    })
                  }
                >
                  <Plus size={15} />
                  Plan a call
                </button>
                <button
                  className="text-btn"
                  disabled={p.date === today}
                  onClick={() =>
                    save(
                      {
                        ...data,
                        people: data.people.map((r) => (r.id === p.id ? { ...r, date: today } : r)),
                      },
                      'Connection logged',
                    )
                  }
                >
                  <Check size={15} />
                  {p.date === today ? 'Connected today' : 'Log today'}
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
export function Insights() {
  const { data, date, setDate, today, ask } = useApp()
  const w = weekly(data, date)
  const counts = data.areas
    .map((a) => ({ a, n: w.tasks.filter((t) => t.area === a.id && t.done).length }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n)
  return (
    <>
      <Heading title="Insights" detail={'Seven days ending ' + fmt(date, { dateStyle: 'medium' })}>
        <DateControl date={date} max={today} step={7} onChange={setDate} />
      </Heading>
      <Stats
        values={[
          ['Plan completed', w.done + ' / ' + w.tasks.length],
          ['Habit consistency', w.habits ? pct(w.hits, w.habits) + '%' : '—'],
          ['Focus time', w.minutes + ' min'],
          ['Average mood', w.mood + ' / 5'],
        ]}
      />
      <div className="grid two section">
        <section className="card">
          <CardHead title="Completed plans" detail="By scheduled day" />
          <Bars range={w.week} values={w.week.map((d) => tasksOn(data, d).filter((t) => t.done).length)} />
        </section>
        <section className="card">
          <CardHead title="Habit check-ins" detail={w.hits + ' of ' + w.habits + ' scheduled'} />
          <Bars
            range={w.week}
            values={w.week.map((d) => habitsOn(data, d).filter((h) => h.checks.includes(d)).length)}
          />
        </section>
      </div>
      <section className="card section">
        <CardHead title="Life balance" detail="Share of completed plans by area" />
        {counts.map(({ a, n }) => (
          <div key={a.id} className="category">
            <div className="split">
              <span>{a.title}</span>
              <strong>
                {n} · {pct(n, w.done)}%
              </strong>
            </div>
            <Meter hue={a.color} n={n} total={w.done} />
          </div>
        ))}
        {!counts.length && (
          <Empty
            icon={Activity}
            title="No completed plans this week"
            detail="Complete a task or event to see the breakdown."
          />
        )}
      </section>
      <button className="ask-row" onClick={() => ask('Review my week')}>
        <Orb />
        Review the last seven days with May <ArrowRight size={16} />
      </button>
    </>
  )
}
