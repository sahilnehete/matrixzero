import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useApp } from './state'
import { IconButton } from './ui'
export function Frame({ children, title }: { children: ReactNode; title: string }) {
  const { show } = useApp(),
    ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('input:not([type=radio]):not([type=hidden]),textarea')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault()
        show(null)
      }}
      onClick={(e) => {
        if (e.target === ref.current && !ref.current?.querySelector('form.form')) show(null)
      }}
    >
      <div className="modal-body">
        <div className="split modal-title">
          <h2 id="modal-title">{title}</h2>
          <IconButton label="Close" icon={X} onClick={() => show(null)} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
