import { useEffect, useState } from 'react'
import { Keyboard, RefreshCw, Info } from 'lucide-react'
import { currencies } from './model'
import { useApp } from './state'
import { Backups } from './Backups'
import { CardHead, Heading, Orb } from './ui'

export function Settings() {
  const { data, save, show } = useApp()
  const { settings: s } = data
  const [name, setName] = useState(s.name),
    [models, setModels] = useState<string[]>([]),
    [hint, setHint] = useState('')
  useEffect(() => setName(s.name), [s.name])
  function update(patch: Partial<typeof s>) {
    return save({ ...data, settings: { ...s, ...patch } }, 'Settings saved')
  }
  async function detect() {
    if (!window.mark) return
    setHint('Looking for local models…')
    try {
      const list = await window.mark.models()
      setModels(list)
      setHint(
        list.length
          ? 'Select a model below, then switch modes in Ask May.'
          : 'No local models found. Install a model using Ollama first.',
      )
    } catch {
      setHint('Couldn’t reach Ollama. Start it on this PC and try again.')
    }
  }
  return (
    <>
      <Heading title="Settings" detail="Make this space your own." />
      <section className="card settings">
        <CardHead title="Preferences" />
        <form
          className="pref"
          onSubmit={(e) => {
            e.preventDefault()
            update({ name: name.trim() })
          }}
        >
          <label htmlFor="name">
            Your name<small>Used in your daily greeting</small>
          </label>
          <div className="actions">
            <input
              id="name"
              placeholder="First name"
              maxLength={36}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button className="secondary">Save</button>
          </div>
        </form>
        <label className="pref">
          Appearance
          <select value={s.theme} onChange={(e) => update({ theme: e.target.value as typeof s.theme })}>
            {['Light', 'Dark', 'System'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="pref">
          <span>
            Currency<small>Changes the label for all amounts without converting them</small>
          </span>
          <select
            value={s.currency}
            onChange={(e) => update({ currency: e.target.value as typeof s.currency })}
          >
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="pref">
          Use 24-hour time
          <input
            type="checkbox"
            role="switch"
            checked={s.clock24}
            onChange={(e) => update({ clock24: e.target.checked })}
          />
        </label>
        {window.mark && (
          <label className="pref">
            <span>
              Desktop notifications<small>Show task titles and focus alerts while Mark Zero is open</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={s.reminders}
              onChange={(e) => update({ reminders: e.target.checked })}
            />
          </label>
        )}
      </section>
      <section className="card settings section">
        <CardHead title="May">
          <Orb />
        </CardHead>
        <p>
          May uses a built-in MiniLM model to understand requests and match your records. Plans and summaries
          are created locally. No account or API key is needed.
        </p>
        {window.mark && (
          <>
            <div className="pref">
              <span>
                Optional Ollama chat
                <small>
                  Use an installed local model for open-ended conversations. May only sends chat messages from
                  that mode to 127.0.0.1 on port 11434. Use a trusted local server.
                </small>
              </span>
              <button className="secondary" onClick={detect}>
                <RefreshCw size={15} />
                Find models
              </button>
            </div>
            {hint && <p role="status">{hint}</p>}
            {(s.model || models.length > 0) && (
              <label className="pref">
                Local model
                <select value={s.model} onChange={(e) => update({ model: e.target.value })}>
                  <option value="">Off</option>
                  {[...new Set([s.model, ...models])].filter(Boolean).map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
      </section>
      <Backups />
      <section className="card settings section">
        <div className="split wrap">
          <span>
            <b>Mark Zero 1.0.1</b>
            <small>Build with AI by Sahil</small>
          </span>
          <div className="actions wrap">
            <button className="secondary" onClick={() => show({ type: 'shortcuts' })}>
              <Keyboard size={17} />
              Shortcuts
            </button>
            <button className="secondary" onClick={() => show({ type: 'about' })}>
              <Info size={16} />
              About
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
