import { useState } from 'react'
import {
  AlarmClock,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  CircleCheck,
  Clock3,
  CornerDownRight,
  Play,
  Plus,
  Timer,
} from 'lucide-react'
import { greeting, longDate } from './dates'
import { habitsOn, tasksOn, streak } from './model'
import { timerLabel, useApp } from './state'
import { CardHead, Empty, HabitButton, IconButton, MoodPicker, Orb, Ring, TaskRow, Tile } from './ui'

export function Home() {
  const { today, data, show, add, edit, go, check, ask, timer, chat, save } = useApp()
  const [question, setQuestion] = useState('')
  const tasks = tasksOn(data, today),
    habits = habitsOn(data, today)
  const complete = tasks.filter((t) => t.done).length,
    checked = habits.filter((h) => h.checks.includes(today)).length
  const overdue = data.tasks.filter((t) => !t.done && t.date < today)
  const starter = [...data.tasks, ...data.habits].some((r) => r.id.startsWith('starter-'))
  const mood = data.health[today]?.mood || 0
  const remaining = tasks.length - complete
  const noun = tasks.some((t) => t.kind === 'event' && !t.done) ? 'item' : 'task'
  const name = data.settings.name.split(' ')[0]
  return (
    <>
      <section className="hero">
        <div className="date-label">
          <CalendarDays size={16} />
          {longDate(today)}
        </div>
        <h1>
          {greeting()}
          {name ? ', ' + name : ''}
        </h1>
        <p>
          {!tasks.length
            ? 'Your schedule is open today.'
            : remaining
              ? 'You have ' + remaining + ' ' + noun + (remaining === 1 ? '' : 's') + ' left today.'
              : 'Everything on today’s plan is done.'}
        </p>
        <form
          className="ask"
          onSubmit={(e) => {
            e.preventDefault()
            if (question.trim()) ask(question)
            else go('May')
          }}
        >
          <button type="button" title="Open May" onClick={() => go('May')} aria-label="Open May">
            <Orb size={27} />
          </button>
          <input
            aria-label="Ask May"
            placeholder="Ask May anything…"
            value={question}
            maxLength={2000}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={!!chat.length && !chat.at(-1)?.response}
          />
          <button aria-label="Send to May" className="send">
            <ArrowUp size={18} />
          </button>
        </form>
      </section>
      <div className="home-grid">
        <section className="card home-plan">
          <CardHead title="Today’s plan" link="Planner">
            <span className="count">
              <Ring n={complete} total={tasks.length} />
              {complete}/{tasks.length}
            </span>
            <IconButton icon={Plus} label="Add task" onClick={() => add('tasks')} />
          </CardHead>
          {overdue.length > 0 && (
            <button className="overdue" onClick={() => go('Planner')}>
              <Clock3 size={15} />
              {overdue.length} overdue <ArrowRight size={15} />
            </button>
          )}
          <div className="task-list">
            {tasks.slice(0, 6).map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
            {!tasks.length && (
              <Empty icon={CalendarDays} title="A clear day" detail="Start with one thing you’d like to do.">
                <button className="text-btn" onClick={() => add('tasks')}>
                  <Plus size={16} />
                  Add a task
                </button>
              </Empty>
            )}
          </div>
          {tasks.length > 6 && (
            <button className="text-btn more" onClick={() => go('Planner')}>
              View all {tasks.length} items <ArrowRight size={14} />
            </button>
          )}
        </section>
        <section className="card home-habits">
          <CardHead title="Daily habits" link="Habits">
            <span className="count">
              <Ring n={checked} total={habits.length} />
              {checked}/{habits.length}
            </span>
            <IconButton icon={Plus} label="Add habit" onClick={() => add('habits')} />
          </CardHead>
          {habits.slice(0, 6).map((h) => (
            <div className="habit-row" key={h.id}>
              <button onClick={() => edit('habits', h)}>
                <Tile item={h} />
                <span className={h.checks.includes(today) ? 'strike' : ''}>{h.title}</span>
                {streak(h, today) > 1 && <small>{streak(h, today)} day streak</small>}
              </button>
              <HabitButton habit={h} day={today} />
            </div>
          ))}
          {!habits.length && (
            <Empty title="No habits scheduled" detail="Build a routine that fits your week.">
              <button className="text-btn" onClick={() => add('habits')}>
                Add a habit <Plus size={15} />
              </button>
            </Empty>
          )}
          {habits.length > 6 && (
            <button className="text-btn more" onClick={() => go('Habits')}>
              All habits <ArrowRight size={14} />
            </button>
          )}
        </section>
        <section className="card home-mood">
          <CardHead title="Daily check-in" link="Health">
            <button className="text-btn" onClick={() => show({ type: 'check', date: today })}>
              {mood ? (
                <>
                  <Check size={14} />
                  Edit
                </>
              ) : (
                <>
                  More <ArrowRight size={14} />
                </>
              )}
            </button>
          </CardHead>
          <p>How are you feeling today?</p>
          <MoodPicker value={mood} choose={(n) => check(today, { mood: n })} />
        </section>
        <section className="card home-focus">
          <CardHead title="Focus timer">
            <Timer size={19} />
          </CardHead>
          <div className="timer-info">
            <div>
              <b>{timerLabel(timer)}</b>
              <p>{data.focus[today] || 0} min focused today</p>
            </div>
            <button
              className="round-play"
              aria-label="Open focus timer"
              onClick={() => show({ type: 'focus' })}
            >
              {timer.end ? <AlarmClock size={22} /> : <Play size={21} fill="currentColor" />}
            </button>
          </div>
        </section>
      </div>
      <footer>
        <span>Build with AI by Sahil</span>
        {starter ? (
          <button
            onClick={() =>
              show({
                type: 'confirm',
                title: 'Remove starter items?',
                body: 'This removes the original starter tasks and habits, including any edits and check-ins on them. Items you created stay in your space.',
                button: 'Remove starters',
                action: () =>
                  save(
                    {
                      ...data,
                      tasks: data.tasks.filter((t) => !t.id.startsWith('starter-')),
                      habits: data.habits.filter((h) => !h.id.startsWith('starter-')),
                    },
                    'Starter items removed',
                  ),
              })
            }
          >
            <CornerDownRight size={15} />
            Remove starter items
          </button>
        ) : (
          <span>
            <CircleCheck size={14} />
            Saved locally
          </span>
        )}
      </footer>
    </>
  )
}
