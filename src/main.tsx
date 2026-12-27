import { createRoot } from 'react-dom/client'
import { load } from './storage'
import { App } from './App'
import '@fontsource-variable/dm-sans/index.css'
import './style.css'

const root = createRoot(document.querySelector('#root')!)
try {
  const initial = load()
  root.render(<App initial={initial} />)
} catch {
  root.render(
    <main className="recovery card">
      <img src="/mark.svg" width="42" alt="" />
      <h1>Can’t open your space</h1>
      <p>
        Mark Zero stopped to protect your records. Check available storage and that you are using the same
        Windows account. See the recovery steps in the installation guide before replacing any files.
      </p>
      <button className="primary" onClick={() => location.reload()}>
        Retry
      </button>
    </main>,
  )
}
