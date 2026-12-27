import { useEffect, useRef, useState } from 'react'
import { AlarmClock, Bell, Check, ChevronRight, Menu, PanelLeft, Plus, Search, X } from 'lucide-react'
import {
  blankCheck,
  type Data,
  type Page,
  newItems,
  alerts,
  type Item,
  type Collection,
  workspaceSchema,
} from './model'
import { dayKey } from './dates'
import { type Modal, type Commit, type Chat, type Timer, timerLabel, AppContext, useApp } from './state'
import { persist } from './storage'
import { IconButton, navIcons, Orb } from './ui'
import { Home } from './Home'
import { Planner, Habits, Goals, Journal, Areas } from './Organize'
import { Health, Finances, People, Insights } from './Life'
import { Settings } from './Settings'
import { Modals } from './Modals'
import { May } from './May'
import { advise, documents } from './may/adviser'
import { forgetModel, understand } from './may/client'

const pages = {
  Today: Home,
  May,
  Planner,
  Habits,
  Goals,
  Journal,
  'Life areas': Areas,
  Health,
  Finances,
  People,
  Insights,
  Settings,
}
const groups: [string, Page[]][] = [
  ['', ['Today', 'May']],
  ['Workspace', ['Planner', 'Habits', 'Goals', 'Journal']],
  ['Life', ['Life areas', 'Health', 'Finances', 'People', 'Insights']],
]
const initTimer: Timer = { duration: 25, remaining: 1500, end: 0 }
function Sidebar({ close }: { close: () => void }) {
  const { view, go, data, timer, show } = useApp()
  function link(v: Page) {
    const Icon = navIcons[v]
    return (
      <button
        key={v}
        aria-label={v}
        aria-current={view === v ? 'page' : undefined}
        className={'nav-item ' + (view === v ? 'active' : '')}
        title={v}
        onClick={() => go(v)}
      >
        {v === 'May' ? <Orb size={21} /> : <Icon size={19} />}
        <span>{v === 'May' ? 'Ask May' : v}</span>
        {v === 'May' && <small>AI</small>}
      </button>
    )
  }
  return (
    <aside>
      <div className="brand">
        <button onClick={() => go('Today')}>
          <img src="/mark.svg" width="33" height="33" alt="" />
          <span>Mark Zero</span>
        </button>
        <IconButton className="mobile-only" icon={X} label="Close menu" onClick={close} />
      </div>
      <nav>
        {groups.map(([label, items]) => (
          <div key={label} className="nav-group">
            {label && <h3>{label}</h3>}
            {items.map(link)}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        {(timer.end > 0 || timer.remaining !== timer.duration * 60) && (
          <button className="timer-active" title="Focus timer" onClick={() => show({ type: 'focus' })}>
            <AlarmClock size={18} />
            <span>Focus · {timerLabel(timer)}</span>
          </button>
        )}
        {link('Settings')}
        <button className="profile" title="Profile settings" onClick={() => go('Settings')}>
          <span className="avatar">{(data.settings.name || 'M').slice(0, 1).toUpperCase()}</span>
          <span className="name">
            {data.settings.name || 'My space'}
            <small>Personal</small>
          </span>
          <ChevronRight size={15} />
        </button>
      </div>
    </aside>
  )
}

export function App({ initial }: { initial: Data }) {
  const [data, setData] = useState(initial),
    [view, setView] = useState<Page>('Today'),
    [modal, show] = useState<Modal | null>(null)
  const [today, setToday] = useState(dayKey()),
    [date, setDate] = useState(today)
  const [, setHour] = useState(new Date().getHours())
  const [toast, setToast] = useState<{ message: string; previous?: Data; error?: boolean } | null>(null)
  const [mini, setMini] = useState(false),
    [mobile, setMobile] = useState(false),
    [timer, setTimer] = useState(initTimer)
  const [chat, setChat] = useState<Chat[]>([]),
    request = useRef(0)
  const scroller = useRef<HTMLElement>(null),
    state = useRef(data)
  const notify = (message: string, error = false) => setToast({ message, error })
  const save: Commit = (next, message, undoable = true) => {
    try {
      const nextData = workspaceSchema.parse(next)
      persist(nextData)
      const previous = state.current
      state.current = nextData
      setData(nextData)
      setToast(message ? { message, previous: undoable ? previous : undefined } : null)
      return true
    } catch (error) {
      notify(
        error instanceof Error && error.name === 'Error'
          ? error.message
          : 'Couldn’t save. Check the fields, available space and storage access.',
        true,
      )
      return false
    }
  }
  function clearChat() {
    request.current++
    setChat([])
    forgetModel()
    window.mark?.cancel()
  }
  function replace(next: Data) {
    if (save(next, 'Workspace updated', false)) {
      clearChat()
      setTimer(initTimer)
      go('Today')
    }
  }
  function go(v: Page, day = dayKey()) {
    setView(v)
    setDate(day)
    show(null)
    setMobile(false)
    scroller.current?.scrollTo({ top: 0 })
  }
  function edit(kind: Collection, item: Item) {
    show({ type: 'edit', kind, item })
  }
  function add(kind: Collection, props = {}) {
    const base = newItems(
      (view === 'Planner' && kind === 'tasks') ||
        (view === 'Finances' && kind === 'transactions' && !date.startsWith(today.slice(0, 7)))
        ? date
        : today,
    )[kind]
    edit(kind, { ...base, ...props })
  }
  function toggle(t: Data['tasks'][number]) {
    save(
      { ...data, tasks: data.tasks.map((r) => (r.id === t.id ? { ...r, done: !r.done } : r)) },
      t.done ? 'Task reopened' : 'Completed',
    )
  }
  function tick(id: string, d: string) {
    const habits = data.habits.map((h) =>
      h.id === id
        ? { ...h, checks: h.checks.includes(d) ? h.checks.filter((day) => day !== d) : [...h.checks, d] }
        : h,
    )
    save({ ...data, habits })
  }
  function check(d: string, patch: Partial<Data['health'][string]>) {
    return save(
      { ...data, health: { ...data.health, [d]: { ...blankCheck(), ...data.health[d], ...patch } } },
      'Check-in saved',
    )
  }
  async function ask(text: string, model = '') {
    const user = text.trim()
    if (!user || (chat.at(-1) && !chat.at(-1)?.response)) return
    const seq = ++request.current
    go('May')
    setChat([...chat, { user }])
    let response,
      source = 'MiniLM · Offline'
    if (model && window.mark) {
      source = model + ' · Ollama'
      try {
        const history = chat
          .filter((c) => c.source === source)
          .slice(-4)
          .flatMap((c) => [
            { role: 'user', content: c.user },
            { role: 'assistant', content: c.response!.body },
          ])
        const body = await window.mark.chat(model, [...history, { role: 'user', content: user }])
        response = { body, actions: [] }
      } catch {
        response = {
          body: 'Couldn’t reach that model. Check that Ollama is running and the model is installed, or choose May offline.',
          actions: [{ type: 'page' as const, page: 'Settings' as const, label: 'Settings' }],
        }
      }
    } else {
      const match = await understand({ text: user, docs: documents(data) })
      if (!match) source = 'Offline · Text fallback'
      response = advise(data, user, today, match)
    }
    if (seq === request.current) setChat([...chat, { user, response, source }])
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobile(false)
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!modal) show({ type: 'search' })
      }
      if (
        modal ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')
      )
        return
      if (e.key === 'n') {
        e.preventDefault()
        show({ type: 'new' })
      }
      if (e.key === '?') {
        e.preventDefault()
        show({ type: 'shortcuts' })
      }
      if (e.key === 'm') {
        e.preventDefault()
        go('May')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal])
  useEffect(() => {
    const theme = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () =>
      (document.documentElement.dataset.theme =
        data.settings.theme === 'System' ? (theme.matches ? 'Dark' : 'Light') : data.settings.theme)
    update()
    theme.addEventListener('change', update)
    return () => theme.removeEventListener('change', update)
  }, [data.settings.theme])
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timeout)
  }, [toast])
  useEffect(() => {
    let last = Date.now()
    const id = setInterval(() => {
      const current = dayKey(),
        now = Date.now(),
        s = state.current
      setHour(new Date().getHours())
      if (today !== current) {
        setToday(current)
        setDate((d) => (d === today ? current : d))
      }
      if (s.settings.reminders && window.mark) {
        for (const t of s.tasks) {
          if (!t.time || t.done || t.date !== current) continue
          const due = new Date(t.date + 'T' + t.time).getTime()
          if (last < due && due <= now && now - due < 120000) window.mark.remind(t.title)
        }
      }
      last = now
    }, 10000)
    return () => clearInterval(id)
  }, [today])
  useEffect(() => {
    if (!timer.end) return
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000))
      if (remaining > 0) {
        setTimer((t) => (t.remaining === remaining ? t : { ...t, remaining }))
        return
      }
      clearInterval(id)
      const s = state.current,
        d = dayKey()
      setTimer({ end: 0, duration: timer.duration, remaining: timer.duration * 60 })
      save({ ...s, focus: { ...s.focus, [d]: (s.focus[d] ?? 0) + timer.duration } }, 'Focus session complete')
      if (s.settings.reminders) window.mark?.remind('Focus session complete. Take a short break.')
    }, 500)
    return () => clearInterval(id)
  }, [timer.end, timer.duration])

  const PageView = pages[view],
    pending = alerts(data, today).some((a) => a.date < today)
  return (
    <AppContext.Provider
      value={{
        data,
        today,
        view,
        date,
        setDate,
        go,
        show,
        modal,
        add,
        edit,
        save,
        notify,
        toggle,
        tick,
        check,
        timer,
        setTimer,
        chat,
        ask,
        clearChat,
        replace,
      }}
    >
      <div className={'shell' + (mini ? ' mini' : '') + (mobile ? ' menu-open' : '')}>
        {mobile && (
          <button className="menu-shade" aria-label="Dismiss menu" onClick={() => setMobile(false)} />
        )}
        <Sidebar close={() => setMobile(false)} />
        <div className="workspace">
          <div className="toolbar">
            <IconButton
              icon={PanelLeft}
              className="wide-only"
              label="Toggle sidebar"
              onClick={() => setMini(!mini)}
            />
            <IconButton
              icon={Menu}
              className="mobile-only"
              label="Open menu"
              onClick={() => setMobile(true)}
            />
            <span className="divider" />
            <strong>{view === 'May' ? 'Ask May' : view}</strong>
            <div className="spacer" />
            <button className="search-btn" aria-label="Search" onClick={() => show({ type: 'search' })}>
              <Search size={17} />
              <span>Search</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="bell">
              <IconButton size={19} icon={Bell} label="Reminders" onClick={() => show({ type: 'alerts' })} />
              {pending && <i />}
            </div>
            <button className="primary new" onClick={() => show({ type: 'new' })}>
              <Plus size={17} />
              New
            </button>
          </div>
          <main ref={scroller} className={'view view-' + view.replace(' ', '')}>
            <div className="content">
              <PageView />
            </div>
          </main>
        </div>
      </div>
      {modal && <Modals key={modal.type} modal={modal} />}
      {toast && (
        <div role="status" className={'toast' + (modal ? ' modal-toast' : '')}>
          {toast.error ? <Bell size={16} /> : <Check size={16} />}
          {toast.message}
          {toast.previous && (
            <button
              onClick={() => {
                if (save(toast.previous!)) notify('Undone')
              }}
            >
              Undo
            </button>
          )}
          <IconButton icon={X} size={14} label="Dismiss" onClick={() => setToast(null)} />
        </div>
      )}
    </AppContext.Provider>
  )
}
