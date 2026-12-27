import { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Flame,
  LayoutGrid,
  NotebookPen,
  PenLine,
  Plus,
  Search,
  Sparkles,
  Target,
} from 'lucide-react'
import { type Task, type Area, areaOf, taskOrder, tasksOn, streak, scheduled, pct } from './model'
import {
  addDays,
  days,
  fmt,
  localDate,
  monthName,
  longDate,
  monthStart,
  relativeDate,
  weekStart,
} from './dates'
import { useApp } from './state'
import {
  AddButton,
  Arrows,
  Badge,
  CardHead,
  Empty,
  FocusButton,
  GoalRow,
  HabitButton,
  Heading,
  IconButton,
  Meter,
  Orb,
  TaskRow,
  Tile,
  Week,
  color,
} from './ui'

export function Planner() {
  const { data, date, today, setDate, ask, add } = useApp()
  const [month, setMonth] = useState(false),
    [filter, setFilter] = useState(''),
    [expand, setExpand] = useState(true)
  const matches = (t: Task) => !filter || t.area === filter
  const rows = tasksOn(data, date).filter(matches)
  const overdue = data.tasks.filter((t) => !t.done && t.date < today && matches(t)).sort(taskOrder)
  const monthDays = days(weekStart(monthStart(date)), 42)
  const done = rows.filter((t) => t.done).length
  return (
    <>
      <Heading title="Planner" detail="Make room for what matters.">
        <FocusButton />
        <AddButton kind="tasks" label="Add task" />
      </Heading>
      <section className="card calendar">
        <CardHead title={monthName(date)}>
          <button className="text-btn" onClick={() => setDate(today)}>
            Today
          </button>
          <button className="secondary" onClick={() => setMonth(!month)}>
            <CalendarDays size={16} />
            {month ? 'Week' : 'Month'}
          </button>
          <Arrows
            move={(n) => setDate(month ? monthStart(date, n) : addDays(date, n * 7))}
            label={month ? 'month' : 'week'}
          />
        </CardHead>
        {month ? (
          <div className="month">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => (
              <small key={x}>{x}</small>
            ))}
            {monthDays.map((d) => {
              const open = tasksOn(data, d).filter((t) => matches(t) && !t.done)
              return (
                <button
                  key={d}
                  aria-label={longDate(d)}
                  aria-pressed={date === d}
                  className={
                    (d === today ? 'current ' : '') +
                    (d === date ? 'active ' : '') +
                    (d.slice(0, 7) !== date.slice(0, 7) ? 'outside' : '')
                  }
                  onClick={() => setDate(d)}
                >
                  <b>{localDate(d).getDate()}</b>
                  {open.length > 0 && <small>{open.length}</small>}
                </button>
              )
            })}
          </div>
        ) : (
          <Week date={date} onSelect={setDate} />
        )}
      </section>
      <section className="card section">
        <CardHead
          title={relativeDate(date, today)}
          detail={fmt(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        >
          <select
            className="compact"
            aria-label="Filter by life area"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All areas</option>
            {data.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <IconButton
            label="Add event"
            icon={CalendarDays}
            onClick={() => add('tasks', { kind: 'event', area: filter || 'work' })}
          />
        </CardHead>
        {rows.length > 0 && (
          <div className="completion">
            <Meter n={done} total={rows.length} />
            <small>
              {done}/{rows.length} done
            </small>
          </div>
        )}
        {rows.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
        {!rows.length && (
          <Empty
            icon={CalendarDays}
            title="Nothing planned here"
            detail="Add a task or block time for an event."
          />
        )}
        <div className="split wrap">
          <button className="subtle" onClick={() => add('tasks', { area: filter || 'work' })}>
            <Plus size={16} />
            Add task
          </button>
          {date >= today && (
            <button className="text-btn" onClick={() => ask('Plan my day ' + date)}>
              <Orb size={18} />
              Plan with May
            </button>
          )}
        </div>
      </section>
      {overdue.length > 0 && date === today && (
        <section className="card section">
          <CardHead title={'Overdue · ' + overdue.length}>
            <button className="text-btn" onClick={() => setExpand(!expand)}>
              {expand ? 'Hide' : 'Show'}
            </button>
          </CardHead>
          {expand && overdue.map((t) => <TaskRow key={t.id} task={t} withDate />)}
        </section>
      )}
    </>
  )
}

export function Habits() {
  const { data, today, date, setDate, edit, ask } = useApp()
  const week = days(weekStart(date))
  const ticks = week.flatMap((d) =>
    data.habits.filter((h) => scheduled(h, d) && d <= today).map((h) => h.checks.includes(d)),
  )
  return (
    <>
      <Heading title="Habits" detail="Small actions, on your own schedule.">
        <AddButton kind="habits" />
      </Heading>
      <section className="card">
        <CardHead
          title={fmt(week[0]) + ' – ' + fmt(week[6], { day: 'numeric', month: 'short', year: 'numeric' })}
          detail={ticks.filter(Boolean).length + ' of ' + ticks.length + ' due check-ins'}
        >
          <button className="text-btn" onClick={() => setDate(today)}>
            This week
          </button>
          <Arrows label="week" move={(n) => setDate(addDays(date, n * 7))} />
        </CardHead>
        {data.habits.length ? (
          <div className="scroll-x">
            <div className="habit-grid">
              <div className="habit-line habit-days">
                <small>Habit</small>
                {week.map((d) => (
                  <span className={d === today ? 'current' : ''} key={d}>
                    {fmt(d, { weekday: 'short' })}
                    <b>{localDate(d).getDate()}</b>
                  </span>
                ))}
                <small>Streak</small>
              </div>
              {data.habits.map((h) => (
                <div className="habit-line" key={h.id}>
                  <button onClick={() => edit('habits', h)}>
                    <Tile item={h} />
                    <strong>{h.title}</strong>
                  </button>
                  {week.map((day) => (
                    <HabitButton habit={h} day={day} key={day} />
                  ))}
                  <span title="Current streak in scheduled days" className="streak">
                    <Flame size={15} />
                    {streak(h, today)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Empty
            icon={CircleCheck}
            title="Create your first habit"
            detail="Choose a routine and the days it fits."
          />
        )}
        <p className="hint">Use the circles to check off scheduled days. Off days don’t break a streak.</p>
      </section>
      <button className="ask-row" onClick={() => ask('How consistent are my habits?')}>
        <Orb />
        Review my habits with May <ArrowRight size={16} />
      </button>
    </>
  )
}

export function Goals() {
  const { data, edit, add, save } = useApp()
  const [status, setStatus] = useState('All')
  const list = data.goals.filter(
    (g) => status === 'All' || (status === 'Completed') === g.progress >= g.target,
  )
  return (
    <>
      <Heading title="Goals" detail="Set a direction and track the next step.">
        <AddButton kind="goals" label="New goal" />
      </Heading>
      <div className="tabs">
        {['All', 'Active', 'Completed'].map((t) => (
          <button key={t} aria-pressed={status === t} onClick={() => setStatus(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="grid two">
        {list.map((g) => {
          const linked = data.tasks.filter((t) => t.goal === g.id).sort(taskOrder)
          const done = g.progress >= g.target
          return (
            <section className="card goal-card" key={g.id}>
              <div className="split">
                <Badge id={g.area} />
                <IconButton icon={PenLine} label={'Edit ' + g.title} onClick={() => edit('goals', g)} />
              </div>
              <button className="edit-title" onClick={() => edit('goals', g)}>
                {g.title}
              </button>
              {g.note && <p className="excerpt">{g.note}</p>}
              <div className="split">
                <span>
                  {g.progress} / {g.target} {g.unit}
                </span>
                {done ? (
                  <span className="good">
                    <Check size={15} />
                    Complete
                  </span>
                ) : (
                  <b>{pct(g.progress, g.target)}%</b>
                )}
              </div>
              <Meter n={g.progress} total={g.target} hue={areaOf(data, g.area).color} />
              <div className="split">
                <small>{g.date ? 'Due ' + fmt(g.date, { dateStyle: 'medium' }) : 'No deadline'}</small>
                {!done && (
                  <button
                    className="secondary"
                    onClick={() =>
                      save(
                        {
                          ...data,
                          goals: data.goals.map((r) =>
                            r.id === g.id ? { ...r, progress: r.progress + 1 } : r,
                          ),
                        },
                        'Goal updated',
                      )
                    }
                  >
                    <Plus size={14} />1 {g.unit}
                  </button>
                )}
              </div>
              <div className="linked">
                {linked.map((t) => (
                  <TaskRow withDate task={t} key={t.id} />
                ))}
                <button className="subtle" onClick={() => add('tasks', { area: g.area, goal: g.id })}>
                  <Plus size={16} />
                  Add a step
                </button>
              </div>
            </section>
          )
        })}
      </div>
      {!list.length && (
        <section className="card">
          <Empty
            icon={Target}
            title={
              status === 'All' ? 'What would you like to achieve?' : 'No ' + status.toLowerCase() + ' goals'
            }
            detail="Start with a clear target like reading 12 books this year."
          >
            {status === 'All' && <AddButton kind="goals" label="Create a goal" />}
          </Empty>
        </section>
      )}
    </>
  )
}
export function Journal() {
  const { data, edit, ask } = useApp()
  const [term, setTerm] = useState(''),
    [area, setArea] = useState('')
  const list = [...data.entries]
    .reverse()
    .filter(
      (r) =>
        (!area || area === r.area) && (r.title + ' ' + r.note).toLowerCase().includes(term.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <Heading title="Journal" detail="Keep thoughts, memories and ideas together.">
        <button className="secondary" onClick={() => ask('Give me a journal prompt')}>
          <Sparkles size={16} />
          Prompt me
        </button>
        <AddButton kind="entries" label="Write entry" />
      </Heading>
      <div className="filters">
        <label>
          <Search size={17} />
          <input
            type="search"
            placeholder="Search entries"
            aria-label="Search entries"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </label>
        <select aria-label="Life area" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">All areas</option>
          {data.areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>
      </div>
      <div className="grid two">
        {list.map((e) => (
          <button className="card journal-card" key={e.id} onClick={() => edit('entries', e)}>
            <span className="split">
              <small>{fmt(e.date, { dateStyle: 'medium' })}</small>
              <Badge id={e.area} />
            </span>
            <strong>{e.title}</strong>
            <p className="excerpt">{e.note}</p>
          </button>
        ))}
      </div>
      {!list.length && (
        <section className="card">
          <Empty
            icon={NotebookPen}
            title={term || area ? 'No matching entries' : 'A blank page'}
            detail={term || area ? 'Try another word or area.' : 'Capture something you’d like to remember.'}
          >
            {!term && !area && <AddButton kind="entries" label="Start writing" />}
          </Empty>
        </section>
      )}
    </>
  )
}
function AreaDetail({ area: a, back }: { area: Area; back: () => void }) {
  const { data, edit, add, go } = useApp()
  const special = ({ health: 'Health', people: 'People', money: 'Finances' } as const)[
    a.id as 'health' | 'people' | 'money'
  ]
  const tasks = data.tasks.filter((t) => t.area === a.id).sort(taskOrder)
  const goals = data.goals.filter((g) => g.area === a.id)
  const habits = data.habits.filter((h) => h.area === a.id)
  const entries = data.entries.filter((e) => e.area === a.id).sort((x, y) => y.date.localeCompare(x.date))
  return (
    <>
      <button className="subtle" onClick={back}>
        <ChevronLeft size={16} />
        All areas
      </button>
      <Heading title={a.title} detail={a.note}>
        {special && (
          <button className="secondary" onClick={() => go(special)}>
            Open {special}
            <ArrowRight size={15} />
          </button>
        )}
        <button className="secondary" onClick={() => edit('areas', a)}>
          <PenLine size={16} />
          Edit area
        </button>
      </Heading>
      <div className="grid two">
        <section className="card">
          <CardHead title="Plan">
            <IconButton label="Add task" icon={Plus} onClick={() => add('tasks', { area: a.id })} />
          </CardHead>
          {tasks.map((t) => (
            <TaskRow task={t} key={t.id} withDate />
          ))}
          {!tasks.length && <Empty title="No tasks" icon={CalendarDays} />}
        </section>
        <section className="card">
          <CardHead title="Goals">
            <IconButton label="Add goal" icon={Plus} onClick={() => add('goals', { area: a.id })} />
          </CardHead>
          {goals.map((g) => (
            <GoalRow key={g.id} goal={g} />
          ))}
          {!goals.length && <Empty icon={Target} title="No goals" />}
        </section>
        <section className="card">
          <CardHead title="Habits">
            <IconButton label="Add habit" icon={Plus} onClick={() => add('habits', { area: a.id })} />
          </CardHead>
          {habits.map((h) => (
            <button className="list-button" key={h.id} onClick={() => edit('habits', h)}>
              <Tile item={h} />
              {h.title}
            </button>
          ))}
          {!habits.length && <Empty title="No habits" />}
        </section>
        <section className="card">
          <CardHead title="Journal">
            <IconButton label="Add entry" icon={Plus} onClick={() => add('entries', { area: a.id })} />
          </CardHead>
          {entries.map((e) => (
            <button className="list-button" key={e.id} onClick={() => edit('entries', e)}>
              <small>{fmt(e.date)}</small>
              {e.title}
            </button>
          ))}
          {!entries.length && <Empty title="No entries" icon={NotebookPen} />}
        </section>
      </div>
    </>
  )
}
export function Areas() {
  const { data, ask } = useApp()
  const [selected, setSelected] = useState('')
  const area = data.areas.find((a) => a.id === selected)
  if (area) return <AreaDetail area={area} back={() => setSelected('')} />
  return (
    <>
      <Heading title="Life areas" detail="See your plans, goals, habits and journal by area.">
        <AddButton kind="areas" label="New area" />
      </Heading>
      <div className="grid three areas">
        {data.areas.map((a) => {
          const tasks = data.tasks.filter((t) => t.area === a.id && !t.done).length,
            goals = data.goals.filter((g) => g.area === a.id && g.progress < g.target).length
          return (
            <button className="card area" style={color(a.color)} key={a.id} onClick={() => setSelected(a.id)}>
              <span className="split">
                <Tile item={a} />
                <ChevronRight size={17} />
              </span>
              <strong>{a.title}</strong>
              <span className="excerpt">{a.note}</span>
              <small>
                <LayoutGrid size={14} />
                {tasks} open · {goals} active {goals === 1 ? 'goal' : 'goals'}
              </small>
            </button>
          )
        })}
      </div>
      <button className="ask-row" onClick={() => ask('Which areas of life need attention?')}>
        <Orb />
        Explore life balance with May <ArrowRight size={16} />
      </button>
    </>
  )
}
