import { useRef, useState, type FormEvent, type ChangeEvent } from 'react'
import { Download, LockKeyhole, ShieldCheck, Upload } from 'lucide-react'
import { exportBackup, isProtected, backupLimit, decodeBackup } from './backup'
import { type Data, fresh } from './model'
import { useApp } from './state'
import { CardHead } from './ui'
import { Frame } from './Frame'

function restore(next: Data) {
  return {
    title: 'Replace your workspace?',
    body:
      'This backup contains ' +
      next.tasks.length +
      ' planned items, ' +
      next.entries.length +
      ' journal entries and ' +
      next.transactions.length +
      ' transactions. Your current records and settings will be replaced and the timer and chat cleared. Export a backup first if needed.',
    button: 'Restore backup',
  }
}
export function BackupDialog({ file }: { file?: File }) {
  const { data, today, notify, show, replace } = useApp()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const active = useRef<HTMLFormElement>(null)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const passphrase = String(fields.get('password'))
    if (!file && passphrase !== fields.get('repeat')) {
      setError('Passphrases do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (file) {
        const next = await decodeBackup(new Uint8Array(await file.arrayBuffer()), passphrase)
        if (active.current) show({ type: 'confirm', ...restore(next), action: () => replace(next) })
      } else if ((await exportBackup(data, today, passphrase)) && active.current) {
        show(null)
        notify('Protected backup exported')
      }
    } catch {
      setError(
        file
          ? 'Couldn’t open this backup. Check the passphrase and file.'
          : 'Unable to export the file. Check storage and access.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Frame title={file ? 'Unlock backup' : 'Protected backup'}>
      <form className="form" ref={active} onSubmit={submit}>
        <p>
          {file
            ? 'Unlock this file to review it before restoring.'
            : 'Use a unique passphrase with at least 12 characters. Store it safely. Mark Zero cannot recover it.'}
        </p>
        <label>
          Passphrase
          <input
            type="password"
            autoComplete={file ? 'current-password' : 'new-password'}
            name="password"
            minLength={12}
            maxLength={512}
            required
          />
        </label>
        {!file && (
          <label>
            Confirm passphrase
            <input
              type="password"
              autoComplete="new-password"
              name="repeat"
              minLength={12}
              maxLength={512}
              required
            />
          </label>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Working…' : file ? 'Unlock' : 'Save protected backup'}
        </button>
      </form>
    </Frame>
  )
}
export function Backups() {
  const { data, today, show, notify, replace } = useApp()
  const input = useRef<HTMLInputElement>(null)
  async function readFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > backupLimit) throw Error()
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (isProtected(bytes)) {
        show({ type: 'backup', file })
        return
      }
      const next = await decodeBackup(bytes)
      show({ type: 'confirm', ...restore(next), action: () => replace(next) })
    } catch {
      notify('Invalid backup. Choose a Mark Zero backup up to 20 MB.', true)
    }
  }
  return (
    <section className="card settings section">
      <CardHead title="Your data">
        <ShieldCheck size={19} />
      </CardHead>
      <p>
        {window.mark
          ? 'Records stay on this device. On Windows they’re protected by your Windows account.'
          : 'The browser version saves data in this browser only. Clearing site data removes it.'}{' '}
        Export a backup regularly. Choose a protected file for private information. Anyone with a plain JSON
        file can read it.
      </p>
      <div className="actions wrap">
        <button className="secondary" onClick={() => show({ type: 'backup' })}>
          <LockKeyhole size={16} />
          Protected backup
        </button>
        <button
          className="secondary"
          onClick={async () => {
            try {
              if (await exportBackup(data, today)) notify('JSON exported')
            } catch {
              notify('Couldn’t export. Check storage and access.', true)
            }
          }}
        >
          <Download size={16} />
          Export JSON
        </button>
        <button className="secondary" onClick={() => input.current?.click()}>
          <Upload size={16} />
          Restore backup
        </button>
        <input hidden ref={input} type="file" accept=".json,.mzero,application/json" onChange={readFile} />
      </div>
      <div className="pref">
        <span>
          Start fresh<small>Remove all records, settings, starter items and chat</small>
        </span>
        <button
          className="delete"
          onClick={() =>
            show({
              type: 'confirm',
              title: 'Erase your workspace?',
              body: 'All records and preferences will be cleared. This cannot be undone. Export a backup first if you may need them.',
              button: 'Erase all data',
              action: () => replace(fresh(today, false)),
            })
          }
        >
          Erase all data
        </button>
      </div>
    </section>
  )
}
