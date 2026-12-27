import { type ReactNode, type CSSProperties } from 'react'
import {
  AlarmClock,
  ArrowUpRight,
  BookOpen,
  Brain,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Coffee,
  Droplets,
  Dumbbell,
  Flag,
  Flower2,
  HandHeart,
  HeartPulse,
  House,
  LayoutGrid,
  Leaf,
  Moon,
  Music,
  NotebookPen,
  Palette,
  PenLine,
  Plane,
  Plus,
  Settings2,
  Sparkles,
  Star,
  Sun,
  Target,
  Timer,
  TreePine,
  UsersRound,
  Wallet,
  Bike,
  UserRound,
  ArrowLeftRight,
  CalendarCheck2,
  type LucideIcon,
} from 'lucide-react'
import {
  type Area,
  type Collection,
  type Page,
  type Task,
  type Habit,
  areaOf,
  type Goal,
  moods,
  pct,
  scheduled,
  labels,
} from './model'
import { useApp } from './state'
import { addDays, dayKey, days, fmt, localDate, relativeDate, timeText, weekStart } from './dates'

export const icons: Record<Area['icon'], LucideIcon> = {
  briefcase: BriefcaseBusiness,
  heart: HeartPulse,
  book: BookOpen,
  people: UsersRound,
  leaf: Leaf,
  wallet: Wallet,
  house: House,
  palette: Palette,
  sun: Sun,
  plane: Plane,
  hand: HandHeart,
  spark: Sparkles,
  target: Target,
  dumbbell: Dumbbell,
  water: Droplets,
  brain: Brain,
  music: Music,
  coffee: Coffee,
  pen: PenLine,
  tree: TreePine,
  moon: Moon,
  star: Star,
  bike: Bike,
  flower: Flower2,
}
export const navIcons: Record<Page, LucideIcon> = {
  Today: Sun,
  May: Sparkles,
  Planner: CalendarDays,
  Habits: CircleCheck,
  Goals: Target,
  Journal: NotebookPen,
  'Life areas': LayoutGrid,
  Health: HeartPulse,
  Finances: Wallet,
  People: UsersRound,
  Insights: ChartNoAxesCombined,
  Settings: Settings2,
}
export const itemIcons: Record<Collection, LucideIcon> = {
  tasks: CalendarCheck2,
  habits: CircleCheck,
  goals: Target,
  entries: NotebookPen,
  transactions: ArrowLeftRight,
  people: UserRound,
  areas: LayoutGrid,
}
export const color = (hue: string) =>
  ({ '--tone': 'var(--' + hue + ')', '--wash': 'var(--' + hue + '-bg)' }) as CSSProperties
export function Orb({ size = 22 }: { size?: number }) {
  return <span aria-hidden="true" className="orb" style={{ width: size, height: size }} />
}
export function IconButton({
  icon: Icon,
  label,
  onClick,
  className = '',
  size = 18,
  disabled = false,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  className?: string
  size?: number
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={'icon-btn ' + className}
    >
      <Icon size={size} />
    </button>
  )
}
export function Tile({ item }: { item: Pick<Area, 'icon' | 'color'> }) {
  const Icon = icons[item.icon]
  return (
    <span className="tile" style={color(item.color)}>
      <Icon size={18} />
    </span>
  )
}
export function Badge({ id }: { id: string }) {
  const { data } = useApp(),
    area = areaOf(data, id)
  return (
    <span className="badge" style={color(area.color)}>
      {area.title}
    </span>
  )
}
export function Heading({
  title,
  detail,
  children,
}: {
  title: string
  detail?: string
  children?: ReactNode
}) {
  return (
    <header className="heading">
      <div>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  )
}
export function AddButton({
  kind,
  label,
  props,
}: {
  kind: Collection
  label?: string
  props?: Partial<Task>
}) {
  const { add } = useApp()
  return (
    <button className="primary" onClick={() => add(kind, props)}>
      <Plus size={17} />
      {label || 'Add ' + labels[kind].toLowerCase()}
    </button>
  )
}
export function CardHead({
  title,
  link,
  children,
  detail,
}: {
  title: string
  link?: Page
  detail?: string
  children?: ReactNode
}) {
  const { go } = useApp()
  return (
    <div className="card-head">
      <div>
        <h2>
          {link ? (
            <button className="head-link" onClick={() => go(link)}>
              {title}
              <ArrowUpRight size={16} />
            </button>
          ) : (
            title
          )}
        </h2>
        {detail && <p className="muted">{detail}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  )
}
export function Empty({
  icon: Icon = CircleCheck,
  title,
  detail,
  children,
}: {
  icon?: LucideIcon
  title: string
  detail?: string
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <Icon size={29} />
      <strong>{title}</strong>
      {detail && <p>{detail}</p>}
      {children}
    </div>
  )
}
export function Meter({ n, total, hue = 'violet' }: { n: number; total: number; hue?: string }) {
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={pct(n, total)}
      style={color(hue)}
    >
      <span style={{ width: pct(n, total) + '%' }} />
    </div>
  )
}
export function Ring({ n, total, size = 19 }: { n: number; total: number; size?: number }) {
  return (
    <svg className="ring" width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <circle r="15" cx="18" cy="18" />
      <circle r="15" cx="18" cy="18" pathLength="100" strokeDasharray={pct(n, total) + ' 100'} />
    </svg>
  )
}
export function Arrows({ move, label = 'day' }: { move: (n: number) => void; label?: string }) {
  return (
    <div className="arrows">
      <IconButton icon={ChevronLeft} label={'Previous ' + label} onClick={() => move(-1)} />
      <IconButton icon={ChevronRight} label={'Next ' + label} onClick={() => move(1)} />
    </div>
  )
}
export function Week({ date, onSelect }: { date: string; onSelect: (day: string) => void }) {
  const { data, today } = useApp()
  return (
    <div className="week">
      {days(weekStart(date)).map((d) => (
        <button
          className={(d === date ? 'active ' : '') + (d === today ? 'current' : '')}
          key={d}
          onClick={() => onSelect(d)}
          aria-label={fmt(d, { dateStyle: 'full' })}
          aria-pressed={d === date}
        >
          <small>{fmt(d, { weekday: 'short' })}</small>
          <b>{localDate(d).getDate()}</b>
          <span>
            {data.tasks
              .filter((t) => t.date === d && !t.done)
              .slice(0, 3)
              .map((t) => (
                <i key={t.id} style={color(areaOf(data, t.area).color)} />
              ))}
          </span>
        </button>
      ))}
    </div>
  )
}
export function TaskRow({ task: t, withDate = false }: { task: Task; withDate?: boolean }) {
  const { toggle, data, today, edit } = useApp()
  return (
    <div className={'task-row ' + (t.done ? 'done' : '')}>
      <button
        type="button"
        role="checkbox"
        aria-checked={t.done}
        aria-label={'Complete ' + t.title}
        className="check"
        onClick={() => toggle(t)}
      >
        {t.done && <Check size={14} strokeWidth={3} />}
      </button>
      <button className="task-info" onClick={() => edit('tasks', t)}>
        <span className="task-name">
          {t.kind === 'event' && <CalendarDays size={15} />}
          {t.priority && <Flag size={13} className="priority" fill="currentColor" />}
          <span>{t.title}</span>
        </span>
        <Badge id={t.area} />
        <time className={withDate && t.date < today && !t.done ? 'late' : ''}>
          {withDate ? relativeDate(t.date, today) : timeText(t.time, data.settings.clock24)}
        </time>
      </button>
    </div>
  )
}
export function HabitButton({ habit: h, day }: { habit: Habit; day: string }) {
  const { today, tick } = useApp()
  const active = h.checks.includes(day),
    enabled = day <= today && scheduled(h, day)
  const label = h.title + ' · ' + fmt(day)
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={'dotcheck ' + (active ? 'hit' : '')}
      style={color(h.color)}
      role="checkbox"
      aria-checked={active}
      disabled={!enabled}
      onClick={() => tick(h.id, day)}
    >
      {active && <Check size={14} strokeWidth={3} />}
    </button>
  )
}
export function MoodPicker({ value, choose }: { value: number; choose: (n: number) => void }) {
  return (
    <div className="moods">
      {moods.map((label, i) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-pressed={i + 1 === value}
          aria-label={label}
          onClick={() => choose(i + 1)}
        >
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round">
            <circle cx="20" cy="20" r="19" fill="var(--face)" stroke="none" />
            {i === 4 ? (
              <path d="M10.5 17q3-5 6 0m7 0q3-5 6 0" />
            ) : (
              <path strokeWidth="3" d="M14 15.8v1.5M26 15.8v1.5" />
            )}
            <path
              d={
                [
                  'M13 29q7-10 14 0',
                  'M14.5 27q5.5-5 11 0',
                  'M14.5 25h11',
                  'M14 23q6 8 12 0',
                  'M12.5 22q7.5 12 15 0Z',
                ][i]
              }
              fill={i === 4 ? 'currentColor' : 'none'}
            />
          </svg>
          <small>{label}</small>
        </button>
      ))}
    </div>
  )
}
export function GoalRow({ goal: g }: { goal: Goal }) {
  const { data, edit, today } = useApp(),
    area = areaOf(data, g.area)
  return (
    <button className="goal-row" onClick={() => edit('goals', g)}>
      <Tile item={area} />
      <span className="flex-fill">
        <span className="split">
          <strong>{g.title}</strong>
          <small>{pct(g.progress, g.target)}%</small>
        </span>
        <Meter n={g.progress} total={g.target} hue={area.color} />
      </span>
      {g.date && g.date < today && g.progress < g.target && <AlarmClock size={16} className="late" />}
    </button>
  )
}
export function FocusButton() {
  const { timer, show } = useApp()
  return (
    <button className="secondary" onClick={() => show({ type: 'focus' })}>
      <Timer size={16} />
      {timer.end ? 'In focus' : 'Focus timer'}
    </button>
  )
}
export function DateControl({
  date,
  onChange,
  max,
  step = 1,
}: {
  date: string
  onChange: (next: string) => void
  max?: string
  step?: number
}) {
  return (
    <div className="date-control">
      <IconButton icon={ChevronLeft} label="Previous date" onClick={() => onChange(addDays(date, -step))} />
      <input
        aria-label="Choose date"
        type="date"
        min="1900-01-01"
        max={max ?? '2199-12-31'}
        value={date}
        onChange={(e) => {
          if (e.target.value && e.target.validity.valid) onChange(e.target.value)
        }}
      />
      <IconButton
        icon={ChevronRight}
        label="Next date"
        disabled={!!max && addDays(date, step) > max}
        onClick={() => onChange(addDays(date, step))}
      />
      {date !== dayKey() && (
        <button className="text-btn" onClick={() => onChange(dayKey())}>
          Today
        </button>
      )}
    </div>
  )
}
