import { BackupDialog } from './Backups'
import { useState } from 'react'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react'
import { type Modal, timerLabel, useApp } from './state'
import { alerts, blankCheck, labels, pages, type Collection } from './model'
import { fmt, longDate, relativeDate, timeText } from './dates'
import { Empty, IconButton, MoodPicker, Orb, itemIcons, navIcons } from './ui'
import { Frame } from './Frame'
import { Editor } from './Editor'
import { records } from './may/adviser'
import { suggestPlan } from './may/plan'

function Finder() {
  const { data, go, edit } = useApp(),
    [text, setText] = useState('')
  const term = text.trim().toLowerCase()
  const results = records(data).filter((r) => (r.item.title + ' ' + r.item.note).toLowerCase().includes(term))
  const nav = pages.filter((v) => v.toLowerCase().includes(term))
  return (
    <Frame title="Search">
      <label className="finder">
        <Search size={18} />
        <input
          aria-label="Search everything"
          placeholder="Search pages, tasks, journal and more…"
          type="search"
          autoFocus
          value={text}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (nav.length) go(nav[0])
              else if (results.length) edit(results[0].kind, results[0].item)
            }
          }}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="search-results">
        {nav.map((v) => {
          const Icon = navIcons[v]
          return (
            <button className="list-button" key={v} onClick={() => go(v)}>
              {v === 'May' ? <Orb size={18} /> : <Icon size={18} />}
              <strong>{v}</strong>
              <div className="spacer" />
              <ArrowRight size={15} />
            </button>
          )
        })}
        {term &&
          results.slice(0, 50).map(({ kind, item }) => {
            const Icon = itemIcons[kind]
            return (
              <button className="list-button" key={item.id} onClick={() => edit(kind, item)}>
                <Icon size={18} />
                <strong className="flex-fill">{item.title}</strong>
                <small>{labels[kind]}</small>
              </button>
            )
          })}
        {!nav.length && !results.length && (
          <Empty icon={Search} title="No results" detail="Try a different name or keyword." />
        )}
        {term && results.length > 50 && <p>Showing the first 50 matches. Refine your search for more.</p>}
      </div>
    </Frame>
  )
}
function CheckIn({ date, patch }: { date: string; patch?: Partial<ReturnType<typeof blankCheck>> }) {
  const { data, show, check, save } = useApp()
  const value = { ...blankCheck(), ...data.health[date], ...patch }
  const [mood, setMood] = useState(value.mood)
  return (
    <Frame title="Daily check-in">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          if (
            check(date, {
              mood,
              water: Number(fields.get('water')),
              move: Number(fields.get('move')),
              sleep: Number(fields.get('sleep')),
              note: String(fields.get('note')).trim(),
            })
          )
            show(null)
        }}
      >
        <p>{longDate(date)}</p>
        <MoodPicker value={mood} choose={(n) => setMood(n === mood ? 0 : n)} />
        <div className="fields">
          <label>
            Sleep (h)
            <input type="number" name="sleep" min="0" max="24" step=".25" defaultValue={value.sleep || ''} />
          </label>
          <label>
            Water (glasses)
            <input type="number" name="water" min="0" max="100" defaultValue={value.water || ''} />
          </label>
          <label>
            Move (min)
            <input type="number" name="move" min="0" max="1440" defaultValue={value.move || ''} />
          </label>
        </div>
        <label>
          Notes
          <textarea
            rows={4}
            name="note"
            maxLength={20000}
            defaultValue={value.note}
            placeholder="What affected your energy today?"
          />
        </label>
        <div className="form-buttons">
          {data.health[date] && (
            <button
              type="button"
              className="delete"
              onClick={() =>
                show({
                  type: 'confirm',
                  title: 'Delete check-in?',
                  body: longDate(date),
                  button: 'Delete',
                  action: () => {
                    const health = { ...data.health }
                    delete health[date]
                    save({ ...data, health }, 'Check-in deleted')
                  },
                })
              }
            >
              Delete
            </button>
          )}
          <div className="spacer" />
          <button className="primary">Save check-in</button>
        </div>
      </form>
    </Frame>
  )
}
function Focus() {
  const { timer, setTimer, data, today } = useApp()
  const reset = (n: number) => setTimer({ duration: n, remaining: n * 60, end: 0 })
  return (
    <Frame title="Focus timer">
      <div className="focus-modal">
        <div className="tabs">
          {[5, 15, 25, 50].map((n) => (
            <button
              key={n}
              disabled={!!timer.end}
              aria-pressed={timer.duration === n}
              onClick={() => reset(n)}
            >
              {n} min
            </button>
          ))}
        </div>
        <div
          className="dial"
          style={{
            background:
              'conic-gradient(var(--violet) ' +
              100 * (1 - timer.remaining / (timer.duration * 60)) +
              '%,var(--violet-bg) 0)',
          }}
        >
          <div>
            {timerLabel(timer)}
            <small>{timer.end ? 'Focusing' : 'Ready'}</small>
          </div>
        </div>
        <div className="actions">
          <button
            className="primary"
            onClick={() => setTimer({ ...timer, end: timer.end ? 0 : Date.now() + timer.remaining * 1000 })}
          >
            {timer.end ? (
              <>
                <Pause size={17} />
                Pause
              </>
            ) : (
              <>
                <Play size={16} />
                {timer.duration * 60 === timer.remaining ? 'Start focus' : 'Resume'}
              </>
            )}
          </button>
          <IconButton label="Reset" icon={RotateCcw} onClick={() => reset(timer.duration)} />
        </div>
        <p>{data.focus[today] || 0} minutes focused today</p>
        <small>Close this panel to keep working. Keep Mark Zero open.</small>
      </div>
    </Frame>
  )
}
export function Modals({ modal: m }: { modal: Modal }) {
  const { data, today, show, add, edit, save, go } = useApp()
  switch (m.type) {
    case 'backup':
      return <BackupDialog file={m.file} />
    case 'edit':
      return <Editor kind={m.kind} item={m.item} />
    case 'focus':
      return <Focus />
    case 'search':
      return <Finder />
    case 'check':
      return <CheckIn date={m.date} patch={m.patch} />
    case 'new':
      return (
        <Frame title="Quick add">
          <div className="quick-grid">
            {(Object.keys(labels) as Collection[]).map((k) => {
              const Icon = itemIcons[k]
              return (
                <button key={k} onClick={() => add(k)}>
                  <Icon size={18} />
                  {labels[k]}
                </button>
              )
            })}
            <button onClick={() => show({ type: 'check', date: today })}>
              <Check size={18} />
              Check-in
            </button>
          </div>
          <button className="ask-row" onClick={() => go('May')}>
            <Orb />
            Create with May <ArrowRight size={15} />
          </button>
        </Frame>
      )
    case 'alerts': {
      const list = alerts(data, today)
      return (
        <Frame title="Reminders">
          {list.length ? (
            list.map((r) => (
              <button
                className="list-button"
                key={r.id}
                onClick={() =>
                  edit(
                    r.kind,
                    data[r.kind].find((item) => item.id === r.id)!,
                  )
                }
              >
                <CalendarDays size={17} />
                <span className="flex-fill">
                  <strong>{r.title}</strong>
                  <small>
                    {relativeDate(r.date, today)} ·{' '}
                    {r.label.includes(':') ? timeText(r.label, data.settings.clock24) : r.label}
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))
          ) : (
            <Empty
              icon={Bell}
              title="You're all caught up"
              detail="Time blocks, overdue tasks, goals and check-ins appear here."
            />
          )}
        </Frame>
      )
    }
    case 'budget':
      return (
        <Frame title="Monthly budget">
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault()
              if (
                save(
                  {
                    ...data,
                    settings: {
                      ...data.settings,
                      budget: Number(new FormData(e.currentTarget).get('limit')),
                    },
                  },
                  'Budget updated',
                )
              )
                show(null)
            }}
          >
            <label>
              Spending limit ({data.settings.currency})
              <input
                name="limit"
                type="number"
                min="0"
                max={1e12}
                step=".01"
                required
                defaultValue={data.settings.budget}
              />
            </label>
            <p>This limit applies to every month. Enter 0 to turn it off.</p>
            <button className="primary">Save budget</button>
          </form>
        </Frame>
      )
    case 'plan': {
      const valid = suggestPlan(data, m.slots[0].date, today)
      const current = m.slots.filter((slot) =>
        valid.some((r) => slot.id === r.id && slot.time === r.time && slot.previous === r.previous),
      )
      return (
        <Frame title="Review times">
          <div className="form">
            <p>{longDate(m.slots[0].date)} · May fills free time from 8 AM to 9 PM.</p>
            {current.map((r) => (
              <div className="split" key={r.id}>
                <span>
                  {r.title}
                  {r.previous !== r.date && <small> · from {fmt(r.previous)}</small>}
                </span>
                <b>{timeText(r.time, data.settings.clock24)}</b>
              </div>
            ))}
            {current.length !== m.slots.length && (
              <p>Some suggestions have expired. Ask May for a fresh plan.</p>
            )}
            <button
              className="primary"
              disabled={!current.length}
              onClick={() => {
                const tasks = data.tasks.map((t) => {
                  const slot = current.find((s) => s.id === t.id)
                  return slot ? { ...t, time: slot.time, date: slot.date } : t
                })
                if (save({ ...data, tasks }, 'Plan scheduled')) go('Planner', m.slots[0].date)
              }}
            >
              Apply {current.length} {current.length === 1 ? 'change' : 'changes'}
            </button>
          </div>
        </Frame>
      )
    }
    case 'confirm':
      return (
        <Frame title={m.title}>
          <div className="form">
            <p>{m.body}</p>
            <div className="form-buttons">
              <button className="secondary" onClick={() => show(null)}>
                Cancel
              </button>
              <button
                className="danger"
                onClick={() => {
                  show(null)
                  m.action()
                }}
              >
                {m.button}
              </button>
            </div>
          </div>
        </Frame>
      )
    case 'shortcuts':
      return (
        <Frame title="Keyboard shortcuts">
          {[
            ['Ctrl K', 'Search'],
            ['N', 'Quick add'],
            ['M', 'Ask May'],
            ['?', 'Shortcuts'],
            ['Esc', 'Close a dialog'],
          ].map(([k, l]) => (
            <div className="split list-button" key={k}>
              {l}
              <kbd>{k}</kbd>
            </div>
          ))}
        </Frame>
      )
    case 'about':
      return (
        <Frame title="Mark Zero">
          <div className="form">
            <img src="/mark.svg" alt="" width={54} />
            <strong>Build with AI by Sahil</strong>
            <p>
              Mark Zero 1.0.1 · MIT License
              <br />
              Copyright © 2026 Sahil Nehete
            </p>
            <p>
              May uses MiniLM from sentence-transformers (Apache 2.0) with ONNX Runtime. See the installed
              license files for full credits.
            </p>
          </div>
        </Frame>
      )
  }
}
