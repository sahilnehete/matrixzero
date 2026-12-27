import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  Leaf,
  Target,
  Trash2,
  Wallet,
  UsersRound,
  ShieldCheck,
} from 'lucide-react'
import { useApp } from './state'
import { Orb } from './ui'
import type { Action } from './may/adviser'
import { newItems } from './model'

const prompts = [
  [CalendarDays, 'Plan my day'],
  [Target, 'What should I focus on next?'],
  [ChartNoAxesCombined, 'Review my week'],
  [Wallet, 'Where is my money going?'],
  [UsersRound, 'Who should I reconnect with?'],
  [Leaf, 'Give me a journal prompt'],
] as const

export function May() {
  const { data, today, ask, chat, clearChat, show, go, edit, notify } = useApp()
  const [value, setValue] = useState(''),
    [generative, setGenerative] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null),
    list = useRef<HTMLDivElement>(null)
  const busy = !!chat.length && !chat.at(-1)?.response,
    model = generative ? data.settings.model : ''
  function send(text: string) {
    if (!text.trim() || busy) return
    ask(text, model)
    setValue('')
    input.current?.focus()
  }
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [chat])
  function act(a: Action) {
    switch (a.type) {
      case 'page':
        return go(a.page)
      case 'edit': {
        const item = data[a.kind].find((r) => r.id === a.id)
        if (item) edit(a.kind, item)
        else notify('That record has been deleted.', true)
        return
      }
      case 'draft': {
        const { kind, item } = a.draft
        const exists = data[kind].find((r) => r.id === item.id)
        if (exists) {
          edit(kind, exists)
          return
        }
        const next = { ...newItems(today)[kind], ...item }
        if ('goal' in next && next.goal && !data.goals.some((g) => g.id === next.goal)) next.goal = ''
        if ('area' in next && !data.areas.some((r) => r.id === next.area)) next.area = 'work'
        return edit(kind, next)
      }
      case 'slots':
        return show({ type: 'plan', slots: a.slots })
      case 'check':
        return show({ type: 'check', date: a.date ?? today, patch: a.patch })
      case 'focus':
        return show({ type: 'focus' })
    }
  }
  return (
    <div className="may-page">
      <div className="split may-top">
        <span>
          <ShieldCheck size={16} />
          {model ? 'Local Ollama · chat only' : 'On this device · May offline'}
        </span>
        {chat.length > 0 && (
          <button
            className="subtle"
            onClick={() =>
              show({
                type: 'confirm',
                title: 'Clear conversation?',
                body: 'This clears the conversation from memory. Your saved records stay as they are.',
                button: 'Clear chat',
                action: clearChat,
              })
            }
          >
            <Trash2 size={15} />
            Clear chat
          </button>
        )}
      </div>
      <div ref={list} className="messages" aria-live="polite">
        {!chat.length ? (
          <div className="may-intro">
            <Orb size={76} />
            <h1>Hi, I’m May</h1>
            <p>
              {model
                ? 'Chat with ' + model + '. Only messages in this mode go to your local server.'
                : 'Plan your day, find a memory or explore patterns in your week.'}
            </p>
            {!model && (
              <div className="prompts">
                {prompts.map(([Icon, label]) => (
                  <button key={label} onClick={() => send(label)}>
                    <Icon size={17} />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          chat.map((c, index) => (
            <div className="exchange" key={index}>
              <div className="user-line">{c.user}</div>
              <div className="assistant">
                <Orb size={29} />
                <div>
                  <strong>May</strong> <small>{c.source}</small>
                  {c.response ? (
                    <>
                      <p>{c.response.body}</p>
                      <div className="actions wrap">
                        {c.response.actions.map((a, i) => (
                          <button key={i} className="secondary" onClick={() => act(a)}>
                            {a.label}
                            <ChevronRight size={14} />
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="thinking">Thinking…</p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      <form
        className="compose"
        onSubmit={(e) => {
          e.preventDefault()
          send(value)
        }}
      >
        <textarea
          aria-label="Message May"
          placeholder={model ? 'Chat with your local model…' : 'Try “Remind me to read tomorrow at 8 pm”'}
          maxLength={2000}
          autoFocus
          ref={input}
          rows={2}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send(value)
            }
          }}
        />
        <div className="split">
          {window.mark && data.settings.model ? (
            <select
              className="compact"
              aria-label="May mode"
              value={model}
              disabled={busy}
              onChange={(e) => setGenerative(!!e.target.value)}
            >
              <option value="">May offline</option>
              <option value={data.settings.model}>{data.settings.model}</option>
            </select>
          ) : (
            <button type="button" className="subtle" onClick={() => go('Settings')}>
              <Orb size={17} />
              May offline
            </button>
          )}
          <button className="send" disabled={busy || !value.trim()} aria-label="Send message">
            <ArrowUp size={18} />
          </button>
        </div>
      </form>
      <small className="disclaimer">
        May can make mistakes. Review suggestions before saving. Chat clears when you quit.
      </small>
    </div>
  )
}
