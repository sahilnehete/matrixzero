import { pad } from './dates'
import { createContext, useContext } from 'react'
import type { Data, Page, Collection, Item, Task, Check } from './model'
import type { Slot } from './may/plan'
import type { Reply } from './may/adviser'

export type Modal =
  | { type: 'edit'; kind: Collection; item: Item }
  | { type: 'check'; date: string; patch?: Partial<Check> }
  | { type: 'search' | 'alerts' | 'new' | 'focus' | 'budget' | 'shortcuts' | 'about' }
  | { type: 'backup'; file?: File }
  | { type: 'plan'; slots: Slot[] }
  | { type: 'confirm'; title: string; body: string; button: string; action: () => void }
export type Commit = (data: Data, message?: string, undoable?: boolean) => boolean
export type Chat = { user: string; response?: Reply; source?: string }
export type Timer = { duration: number; remaining: number; end: number }
export interface AppState {
  data: Data
  today: string
  date: string
  view: Page
  modal: Modal | null
  setDate: (d: string) => void
  go: (v: Page, date?: string) => void
  show: (m: Modal | null) => void
  add: (kind: Collection, props?: Partial<Task> | Partial<Item>) => void
  edit: (kind: Collection, item: Item) => void
  save: Commit
  notify: (message: string, error?: boolean) => void
  check: (date: string, patch: Partial<Check>) => boolean
  toggle: (t: Task) => void
  tick: (id: string, date: string) => void
  timer: Timer
  setTimer: (value: Timer) => void
  chat: Chat[]
  ask: (text: string, model?: string) => void
  clearChat: () => void
  replace: (next: Data) => void
}
export const AppContext = createContext<AppState | null>(null)
export function useApp() {
  return useContext(AppContext)!
}
declare global {
  interface Window {
    mark?: {
      load: () => string | null
      save: (json: string) => boolean
      exportFile: (bytes: Uint8Array, name: string) => Promise<boolean>
      remind: (text: string) => void
      models: () => Promise<string[]>
      chat: (model: string, messages: { role: string; content: string }[]) => Promise<string>
      cancel: () => void
    }
  }
}

export const timerLabel = (t: Timer) => pad(Math.floor(t.remaining / 60)) + ':' + pad(t.remaining % 60)
