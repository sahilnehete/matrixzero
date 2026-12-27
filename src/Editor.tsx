import { useState, type FormEvent, type ReactNode } from 'react'
import { Check, Trash2 } from 'lucide-react'
import { type Repeat, occurrences, relativeDate } from './dates'
import {
  uid,
  allWeek,
  baseAreas,
  categories,
  hues,
  labels,
  symbols,
  type Area,
  type Collection,
  type Data,
  type Goal,
  type Habit,
  type Item,
  type Task,
} from './model'
import { useApp } from './state'
import { color, icons } from './ui'
import { Frame } from './Frame'

function DateField({
  label,
  value,
  max,
  optional = false,
}: {
  label: string
  value: string
  max?: string
  optional?: boolean
}) {
  return (
    <label>
      {label}
      <input
        name="date"
        type="date"
        required={!optional}
        defaultValue={value}
        min="1900-01-01"
        max={max || '2199-12-31'}
      />
    </label>
  )
}
function StylePicker({ item }: { item: Area | Habit }) {
  const [icon, setIcon] = useState(item.icon),
    [hue, setHue] = useState(item.color)
  return (
    <div className="style-picker" style={color(hue)}>
      <input type="hidden" name="icon" value={icon} />
      <input type="hidden" name="color" value={hue} />
      <span>Icon & color</span>
      <div>
        {symbols.map((name) => {
          const Icon = icons[name]
          return (
            <button
              type="button"
              key={name}
              aria-label={name}
              title={name}
              aria-pressed={icon === name}
              onClick={() => setIcon(name)}
            >
              <Icon size={17} />
            </button>
          )
        })}
      </div>
      <div className="colors">
        {hues.map((h) => (
          <button
            type="button"
            aria-label={h}
            aria-pressed={hue === h}
            style={color(h)}
            title={h}
            key={h}
            onClick={() => setHue(h)}
          >
            {hue === h && <Check size={15} />}
          </button>
        ))}
      </div>
    </div>
  )
}
function Choice({
  name,
  options,
  initial,
  onChange,
}: {
  name: string
  options: string[]
  initial: string
  onChange?: (value: string) => void
}) {
  return (
    <div className="choice">
      {options.map((v) => (
        <label key={v}>
          <input
            type="radio"
            name={name}
            value={v}
            defaultChecked={initial === v}
            onChange={() => onChange?.(v)}
          />
          <span>{v}</span>
        </label>
      ))}
    </div>
  )
}

export function Editor({ kind, item }: { kind: Collection; item: Item }) {
  const { data, save, today, show } = useApp()
  const exists = data[kind].some((r) => r.id === item.id)
  const [error, setError] = useState(''),
    [confirm, setConfirm] = useState(false)
  const [area, setArea] = useState('area' in item ? item.area : '')
  const [event, setEvent] = useState('kind' in item && item.kind === 'event')
  const label = event ? 'Event' : labels[kind]
  const [repeat, setRepeat] = useState<Repeat>('once')
  const [goal, setGoal] = useState('goal' in item ? item.goal : '')
  const [week, setWeek] = useState('weekdays' in item ? item.weekdays : [])
  const assigned =
    kind === 'areas' &&
    [...data.tasks, ...data.entries, ...data.goals, ...data.habits].some((r) => r.area === item.id)
  const removable = exists && !(kind === 'areas' && baseAreas.some((a) => a.id === item.id))
  function remove() {
    const next = { ...data, [kind]: data[kind].filter((r) => r.id !== item.id) }
    if (kind === 'goals') next.tasks = data.tasks.map((t) => (t.goal === item.id ? { ...t, goal: '' } : t))
    if (save(next, label + ' removed')) show(null)
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const get = (field: string) => String(form.get(field) ?? '').trim()
    const title = get('title'),
      note = get('note'),
      date = get('date')
    if (!title) return setError('Please enter a name or title.')
    let next: Item = { ...item, title, note }
    switch (kind) {
      case 'tasks':
        next = {
          ...(item as Task),
          title,
          note,
          date,
          area,
          goal,
          kind: get('kind') === 'Event' ? 'event' : 'task',
          time: get('time'),
          duration: +get('duration'),
          priority: form.has('priority'),
          done: form.has('done'),
        }
        break
      case 'goals':
        if (+get('progress') > +get('target'))
          return setError('Progress cannot exceed your target. Raise the target or reduce progress.')
        next = {
          id: item.id,
          title,
          note,
          area,
          date,
          target: +get('target'),
          progress: +get('progress'),
          unit: get('unit'),
        }
        break
      case 'habits':
        if (!week.length) return setError('Choose one or more days for your habit.')
        next = {
          ...(item as Habit),
          title,
          note,
          area,
          start: date,
          weekdays: week,
          icon: get('icon') as Area['icon'],
          color: get('color') as Area['color'],
        }
        break
      case 'entries':
        next = { id: item.id, title, note, area, date }
        break
      case 'people':
        next = { id: item.id, title, note, date, interval: +get('interval'), relation: get('relation') }
        break
      case 'transactions':
        next = {
          id: item.id,
          title,
          note,
          date,
          income: get('flow') === 'Income',
          amount: +get('amount'),
          category: get('category') as (typeof categories)[number],
        }
        break
      case 'areas':
        if (data.areas.some((a) => a.id !== item.id && a.title.toLowerCase() === title.toLowerCase()))
          return setError('This area name is already in use.')
        next = {
          id: item.id,
          title,
          note,
          icon: get('icon') as Area['icon'],
          color: get('color') as Area['color'],
        }
        break
    }
    if (!exists && kind === 'tasks' && repeat !== 'once') {
      const dates = occurrences(date, repeat, Number(get('count')))
      if (dates.at(-1)! > '2199-12-31') return setError('Choose an earlier end date.')
      const created = dates.map((date, i) => ({
        ...(next as Task),
        id: i ? uid() : next.id,
        date,
        done: i ? false : (next as Task).done,
      }))
      if (save({ ...data, tasks: [...data.tasks, ...created] }, created.length + ' planned items added'))
        show(null)
      else setError('Could not save your schedule.')
      return
    }
    const rows = exists ? data[kind].map((r) => (r.id === item.id ? next : r)) : [...data[kind], next]
    if (
      save(
        { ...data, [kind]: rows },
        label +
          (exists ? ' updated' : ' added') +
          (kind === 'tasks' && date !== today ? ' · ' + relativeDate(date, today) : ''),
      )
    )
      show(null)
    else setError('Unable to save. Check the details and available space.')
  }
  let extra: ReactNode = null
  const areaField = (
    <label>
      Life area
      <select
        value={area}
        onChange={(e) => {
          setArea(e.target.value)
          if (data.goals.find((g) => g.id === goal)?.area !== e.target.value) setGoal('')
        }}
      >
        {data.areas.map((a) => (
          <option key={a.id} value={a.id}>
            {a.title}
          </option>
        ))}
      </select>
    </label>
  )
  if (kind === 'tasks') {
    const t = item as Task
    extra = (
      <>
        <div className="fields">
          <DateField label="Date" value={t.date} />
          <label>
            Time
            <input type="time" name="time" defaultValue={t.time} />
          </label>
          <label>
            Minutes
            <input type="number" name="duration" min="1" max="1440" defaultValue={t.duration} required />
          </label>
        </div>
        {!exists && (
          <>
            <div className="fields">
              <label>
                Repeat
                <select value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
                  <option value="once">Once</option>
                  <option value="daily">Daily</option>
                  <option value="weekdays">On following weekdays</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
              {repeat !== 'once' && (
                <label>
                  Occurrences
                  <input type="number" min="2" max="52" defaultValue={4} name="count" required />
                </label>
              )}
            </div>
            {repeat !== 'once' && <small>Includes the first date. Each copy can be edited separately.</small>}
          </>
        )}
        <div className="fields">
          {areaField}
          <label>
            Linked goal
            <select
              value={goal}
              onChange={(e) => {
                const goal = e.target.value
                setGoal(goal)
                if (goal) setArea(data.goals.find((g) => g.id === goal)!.area)
              }}
            >
              <option value="">None</option>
              {data.goals.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="fields">
          <label className="inline">
            <input type="checkbox" name="priority" defaultChecked={t.priority} />
            High priority
          </label>
          <label className="inline">
            <input type="checkbox" name="done" defaultChecked={t.done} />
            Completed
          </label>
        </div>
      </>
    )
  } else if (kind === 'habits') {
    const h = item as Habit
    extra = (
      <>
        <div className="fields">
          {areaField}
          <DateField label="Start date" value={h.start} />
        </div>
        <div className="repeat">
          <span>Repeat on</span>
          <div>
            {allWeek.map((day) => (
              <button
                type="button"
                key={day}
                aria-pressed={week.includes(day)}
                onClick={() => setWeek(week.includes(day) ? week.filter((d) => d !== day) : [...week, day])}
              >
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][day]}
              </button>
            ))}
          </div>
        </div>
        <StylePicker item={h} />
      </>
    )
  } else if (kind === 'goals') {
    const g = item as Goal
    extra = (
      <>
        <div className="fields">
          {areaField}
          <DateField label="Due date · optional" value={g.date} optional />
        </div>
        <div className="fields">
          <label>
            Progress
            <input type="number" name="progress" min={0} max={99999999} required defaultValue={g.progress} />
          </label>
          <label>
            Target
            <input type="number" name="target" min={1} max={99999999} required defaultValue={g.target} />
          </label>
          <label>
            Unit
            <input name="unit" defaultValue={g.unit} maxLength={35} placeholder="books" />
          </label>
        </div>
        <small>Update progress here. Linked tasks are tracked separately.</small>
      </>
    )
  } else if (kind === 'people') {
    const p = item as Data['people'][number]
    extra = (
      <>
        <label>
          Relationship
          <input
            name="relation"
            maxLength={80}
            defaultValue={p.relation}
            placeholder="Friend, family, mentor…"
          />
        </label>
        <div className="fields">
          <DateField label="Last connected" value={p.date} max={today} />
          <label>
            Check in every (days)
            <input type="number" name="interval" min={1} max={3650} required defaultValue={p.interval} />
          </label>
        </div>
      </>
    )
  } else if (kind === 'entries') {
    extra = (
      <div className="fields">
        <DateField label="Date" value={(item as Data['entries'][number]).date} />
        {areaField}
      </div>
    )
  } else if (kind === 'transactions') {
    const t = item as Data['transactions'][number]
    extra = (
      <>
        <div className="fields">
          <label>
            Amount ({data.settings.currency})
            <input
              name="amount"
              type="number"
              min=".01"
              max={1e12}
              step=".01"
              required
              defaultValue={t.amount || ''}
              placeholder="0.00"
            />
          </label>
          <DateField label="Date" value={t.date} />
        </div>
        <label>
          Category
          <select name="category" defaultValue={t.category}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </>
    )
  } else if (kind === 'areas') extra = <StylePicker item={item as Area} />
  return (
    <Frame title={(exists ? 'Edit ' : 'New ') + label.toLowerCase()}>
      {confirm ? (
        <div className="form">
          <p>
            Remove “{item.title}” from your space?{' '}
            {kind === 'goals' ? 'Linked tasks will stay in your plan.' : ''}
          </p>
          <div className="form-buttons">
            <button className="secondary" onClick={() => setConfirm(false)}>
              Keep
            </button>
            <button className="danger" onClick={remove}>
              Delete
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="form">
          {kind === 'tasks' && (
            <Choice
              name="kind"
              onChange={(v) => setEvent(v === 'Event')}
              options={['Task', 'Event']}
              initial={(item as Task).kind === 'event' ? 'Event' : 'Task'}
            />
          )}
          {kind === 'transactions' && (
            <Choice
              name="flow"
              options={['Expense', 'Income']}
              initial={(item as Data['transactions'][number]).income ? 'Income' : 'Expense'}
            />
          )}
          <label>
            {kind === 'people' || kind === 'areas' ? 'Name' : 'Title'}
            <input
              name="title"
              defaultValue={item.title}
              required
              autoFocus
              maxLength={kind === 'areas' ? 36 : 180}
              placeholder={
                {
                  tasks: 'What needs doing?',
                  entries: 'Give this entry a title',
                  habits: 'Read 10 pages',
                  goals: 'Run a 5K',
                  areas: 'Life area',
                  people: 'Someone you care about',
                  transactions: 'What was it for?',
                }[kind]
              }
            />
          </label>
          {extra}
          <label>
            {kind === 'entries' ? 'Entry' : kind === 'areas' ? 'Description' : 'Notes'}
            <textarea
              name="note"
              rows={kind === 'entries' ? 9 : 2}
              maxLength={20000}
              placeholder={kind === 'entries' ? 'What’s on your mind?' : 'Optional'}
              defaultValue={item.note}
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {assigned && <small>Move linked records before deleting this area.</small>}
          <div className="form-buttons">
            {removable && (
              <button
                type="button"
                disabled={assigned}
                className="delete"
                onClick={() => setConfirm(true)}
                aria-label="Delete"
              >
                <Trash2 size={17} />
              </button>
            )}
            <div className="spacer" />
            <button className="secondary" type="button" onClick={() => show(null)}>
              Cancel
            </button>
            <button type="submit" className="primary">
              {exists ? 'Save changes' : 'Save ' + label.toLowerCase()}
            </button>
          </div>
        </form>
      )}
    </Frame>
  )
}
